
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";

export interface PrayerTimes {
  Fajr: string;
  Sunrise: string;
  Dhuhr: string;
  Asr: string;
  Maghrib: string;
  Isha: string;
}

export interface CurrentLocation {
  latitude: number;
  longitude: number;
  city: string;
}

const LOCATION_STORAGE_KEY = "ATHAR_SAVED_LOCATION";
const PRAYER_CACHE_PREFIX = "ATHAR_PRAYER_CACHE";
const API_TIMEOUT = 15000;
const PRAYER_METHOD = 5;
const MAX_RETRIES = 2;

const pendingRequests = new Map<string, Promise<PrayerTimes>>();

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ==============================
// الموقع
// ==============================

function isValidLocation(
  location: unknown,
): location is CurrentLocation {
  if (typeof location !== "object" || location === null) {
    return false;
  }

  const value = location as Record<string, unknown>;

  return (
    typeof value.latitude === "number" &&
    Number.isFinite(value.latitude) &&
    value.latitude >= -90 &&
    value.latitude <= 90 &&
    typeof value.longitude === "number" &&
    Number.isFinite(value.longitude) &&
    value.longitude >= -180 &&
    value.longitude <= 180 &&
    typeof value.city === "string" &&
    value.city.trim().length > 0
  );
}

export async function getSavedLocation(): Promise<CurrentLocation | null> {
  try {
    const saved = await AsyncStorage.getItem(LOCATION_STORAGE_KEY);

    if (!saved) return null;

    const location: unknown = JSON.parse(saved);

    return isValidLocation(location) ? location : null;
  } catch (error) {
    console.log("ATHAR: Could not read saved location:", error);
    return null;
  }
}

async function saveLocation(
  location: CurrentLocation,
): Promise<void> {
  await AsyncStorage.setItem(
    LOCATION_STORAGE_KEY,
    JSON.stringify(location),
  );

  console.log("ATHAR: Location saved:", location.city);
}

export async function getCurrentLocation(): Promise<CurrentLocation> {
  try {
    let permission = await Location.getForegroundPermissionsAsync();

    if (permission.status !== "granted" && permission.canAskAgain) {
      permission = await Location.requestForegroundPermissionsAsync();
    }

    if (permission.status !== "granted") {
      throw new Error("Location permission not granted");
    }

    const location = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });

    const { latitude, longitude } = location.coords;

    const result: CurrentLocation = {
      latitude,
      longitude,
      city: "موقعك الحالي",
    };

    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      throw new Error("Invalid location coordinates");
    }

    try {
      const addresses = await Location.reverseGeocodeAsync({
        latitude,
        longitude,
      });

      const place = addresses[0];

      result.city =
        place?.city ||
        place?.district ||
        place?.subregion ||
        place?.region ||
        "موقعك الحالي";
    } catch (error) {
      console.log("ATHAR: Reverse geocoding unavailable:", error);
    }

    await saveLocation(result);

    return result;
  } catch (error) {
    console.warn("ATHAR: Could not get current location:", error);

    const savedLocation = await getSavedLocation();

    if (savedLocation) {
      console.log("ATHAR: Using saved location.");
      return savedLocation;
    }

    throw new Error(
      "تعذر تحديد موقعك ولا يوجد موقع محفوظ. تأكد من تفعيل الموقع والسماح للتطبيق باستخدامه.",
    );
  }
}

export async function refreshAndSaveLocation(): Promise<CurrentLocation> {
  return getCurrentLocation();
}

export async function getAvailableLocation(): Promise<CurrentLocation> {
  const saved = await getSavedLocation();

  if (saved) return saved;

  return getCurrentLocation();
}

// ==============================
// التاريخ ومفتاح التخزين
// ==============================

function getLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getCacheKey(
  date: Date,
  latitude: number,
  longitude: number,
): string {
  const lat = latitude.toFixed(4);
  const lon = longitude.toFixed(4);

  return `${PRAYER_CACHE_PREFIX}_${getLocalDateKey(date)}_${lat}_${lon}`;
}

// ==============================
// التحقق من المواقيت
// ==============================

function isValidPrayerTimes(value: unknown): value is PrayerTimes {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const timings = value as Record<string, unknown>;

  const keys: (keyof PrayerTimes)[] = [
    "Fajr",
    "Sunrise",
    "Dhuhr",
    "Asr",
    "Maghrib",
    "Isha",
  ];

  return keys.every((key) => {
    const time = timings[key];

    return (
      typeof time === "string" &&
      /^\d{1,2}:\d{2}/.test(time.trim())
    );
  });
}

// ==============================
// قراءة وحفظ Cache
// ==============================

async function getCachedPrayerTimes(
  cacheKey: string,
): Promise<PrayerTimes | null> {
  try {
    const cached = await AsyncStorage.getItem(cacheKey);

    if (!cached) return null;

    const parsed: unknown = JSON.parse(cached);

    return isValidPrayerTimes(parsed) ? parsed : null;
  } catch (error) {
    console.log("ATHAR: Cache read failed:", error);
    return null;
  }
}

async function saveCachedPrayerTimes(
  cacheKey: string,
  timings: PrayerTimes,
): Promise<void> {
  try {
    await AsyncStorage.setItem(
      cacheKey,
      JSON.stringify(timings),
    );
  } catch (error) {
    console.log("ATHAR: Cache save failed:", error);
  }
}

// ==============================
// طلب API مع معالجة 429
// ==============================

async function fetchPrayerTimes(
  url: string,
): Promise<PrayerTimes> {
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    const controller = new AbortController();

    const timeout = setTimeout(() => {
      controller.abort();
    }, API_TIMEOUT);

    try {
      const response = await fetch(url, {
        signal: controller.signal,
      });

      if (response.status === 429) {
        if (attempt === MAX_RETRIES) {
          throw new Error("Prayer API rate limit exceeded (429)");
        }

        const retryAfter = Number(
          response.headers.get("Retry-After"),
        );

        const waitTime =
          Number.isFinite(retryAfter) && retryAfter > 0
            ? Math.min(retryAfter * 1000, 30000)
            : (attempt + 1) * 5000;

        console.warn(
          `ATHAR: API rate limited. Retrying after ${waitTime}ms`,
        );

        await delay(waitTime);
        continue;
      }

      if (!response.ok) {
        throw new Error(
          `Prayer API error: HTTP ${response.status}`,
        );
      }

      const result: unknown = await response.json();

      if (typeof result !== "object" || result === null) {
        throw new Error("Invalid prayer API response");
      }

      const data = result as {
        code?: number;
        data?: {
          timings?: unknown;
        };
      };

      if (
        data.code !== 200 ||
        !isValidPrayerTimes(data.data?.timings)
      ) {
        throw new Error("Invalid prayer times response");
      }

      return data.data.timings;
    } catch (error) {
      if (
        error instanceof Error &&
        error.name === "AbortError"
      ) {
        throw new Error("انتهت مهلة الاتصال بخدمة مواقيت الصلاة");
      }

      if (attempt === MAX_RETRIES || (
        error instanceof Error &&
        error.message.includes("(429)")
      )) {
        throw error;
      }

      console.warn("ATHAR: Prayer API request failed:", error);
      await delay((attempt + 1) * 2000);
    } finally {
      clearTimeout(timeout);
    }
  }

  throw new Error("تعذر الحصول على مواقيت الصلاة");
}

// ==============================
// حساب مواقيت الصلاة
// ==============================

export async function getPrayerTimesForDate(
  date: Date,
  latitude?: number,
  longitude?: number,
): Promise<PrayerTimes> {
  if (Number.isNaN(date.getTime())) {
    throw new Error("تاريخ حساب المواقيت غير صحيح");
  }

  let lat = latitude;
  let lon = longitude;

  if (lat === undefined && lon === undefined) {
    const location = await getAvailableLocation();

    lat = location.latitude;
    lon = location.longitude;
  } else if (lat === undefined || lon === undefined) {
    throw new Error("يجب توفير إحداثيات الموقع كاملة");
  }

  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lon) ||
    lat! < -90 ||
    lat! > 90 ||
    lon! < -180 ||
    lon! > 180
  ) {
    throw new Error("إحداثيات الموقع غير صحيحة");
  }

  const cacheKey = getCacheKey(date, lat!, lon!);

  // استخدام البيانات المحفوظة أولًا
  const cached = await getCachedPrayerTimes(cacheKey);

  if (cached) {
    console.log("ATHAR: Using cached prayer times:", getLocalDateKey(date));
    return cached;
  }

  // منع الطلبات المتكررة لنفس اليوم والموقع
  const pending = pendingRequests.get(cacheKey);

  if (pending) {
    console.log("ATHAR: Reusing pending prayer request.");
    return pending;
  }

  const timestamp = Math.floor(date.getTime() / 1000);

  const url =
    `https://api.aladhan.com/v1/timings/${timestamp}` +
    `?latitude=${lat}&longitude=${lon}&method=${PRAYER_METHOD}`;

  const request = (async (): Promise<PrayerTimes> => {
    try {
      const timings = await fetchPrayerTimes(url);

      await saveCachedPrayerTimes(cacheKey, timings);

      console.log(
        "ATHAR: Prayer times fetched and cached:",
        getLocalDateKey(date),
      );

      return timings;
    } catch (error) {
      // لو الطلب فشل، نتحقق مرة أخيرة من وجود بيانات محفوظة
      const fallback = await getCachedPrayerTimes(cacheKey);

      if (fallback) {
        console.warn("ATHAR: Using cached times after API failure.");
        return fallback;
      }

      console.error("ATHAR: Failed to fetch prayer times:", error);
      throw error;
    } finally {
      pendingRequests.delete(cacheKey);
    }
  })();

  pendingRequests.set(cacheKey, request);

  return request;
}

// ==============================
// مواقيت اليوم
// ==============================

export async function getPrayerTimes(): Promise<PrayerTimes> {
  const location = await getAvailableLocation();

  return getPrayerTimesForDate(
    new Date(),
    location.latitude,
    location.longitude,
  );
}
