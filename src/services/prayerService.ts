
import * as Location from 'expo-location';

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

// تحديد الموقع الحالي واسم المحافظة

export async function getCurrentLocation(): Promise<CurrentLocation> {
  const { status } =
    await Location.requestForegroundPermissionsAsync();

  if (status !== 'granted') {
    throw new Error('لازم تسمح للتطبيق بالوصول للموقع');
  }

  const location = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.Balanced,
  });

  const { latitude, longitude } = location.coords;

  let city = 'موقعك الحالي';

 try {
  const address = await Location.reverseGeocodeAsync({
    latitude,
    longitude,
  });

  const place = address[0];

  city =
    place?.city ||
    place?.district ||
    place?.subregion ||
    place?.region ||
    'موقعك الحالي';
} catch {
  city = 'موقعك الحالي';
}

  return {
    latitude,
    longitude,
    city,
  };
}


// حساب مواقيت الصلاة حسب الموقع
export async function getPrayerTimesForDate(
  date: Date,
  latitude?: number,
  longitude?: number
): Promise<PrayerTimes> {
  let lat = latitude;
  let lon = longitude;

  if (lat === undefined || lon === undefined) {
    const location = await getCurrentLocation();

    lat = location.latitude;
    lon = location.longitude;
  }

  const timestamp = Math.floor(date.getTime() / 1000);

  const url =
    `https://api.aladhan.com/v1/timings/${timestamp}` +
    `?latitude=${lat}&longitude=${lon}&method=5`;

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error('Failed to fetch prayer times');
  }

  const result = await response.json();

  if (result.code !== 200 || !result.data?.timings) {
    throw new Error('Invalid prayer times response');
  }

  return result.data.timings;
}

// مواقيت اليوم حسب موقعك الحالي
export async function getPrayerTimes(): Promise<PrayerTimes> {
  const location = await getCurrentLocation();

  return getPrayerTimesForDate(
    new Date(),
    location.latitude,
    location.longitude
  );
}
