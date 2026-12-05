
import { useCallback, useEffect, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useRouter } from "expo-router";

import {
  getCurrentLocation,
  getPrayerTimesForDate,
  type PrayerTimes,
} from "../../services/prayerService";

const prayerList = [
  { name: "الفجر", key: "Fajr" },
  { name: "الظهر", key: "Dhuhr" },
  { name: "العصر", key: "Asr" },
  { name: "المغرب", key: "Maghrib" },
  { name: "العشاء", key: "Isha" },
];

function parsePrayerTime(time?: string) {
  if (!time) return null;

  const match = time.match(/^(\d{1,2}):(\d{2})/);

  if (!match) return null;

  const hours = Number(match[1]);
  const minutes = Number(match[2]);

  if (
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return null;
  }

  return { hours, minutes };
}

function formatPrayerTime(time?: string) {
  const parsed = parsePrayerTime(time);

  if (!parsed) return "--";

  const date = new Date();
  date.setHours(parsed.hours, parsed.minutes, 0, 0);

  return date.toLocaleTimeString("ar-EG", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

function getNextPrayer(times: PrayerTimes, now: Date) {
  for (const prayer of prayerList) {
    const time = times[prayer.key as keyof PrayerTimes];
    const parsed = parsePrayerTime(time);

    if (!parsed) continue;

    const prayerDate = new Date(now);

    prayerDate.setHours(
      parsed.hours,
      parsed.minutes,
      0,
      0
    );

    if (prayerDate.getTime() > now.getTime()) {
      return {
        ...prayer,
        date: prayerDate,
        time,
      };
    }
  }

  const fajr = parsePrayerTime(times.Fajr);

  if (!fajr) return null;

  const tomorrowFajr = new Date(now);

  tomorrowFajr.setDate(tomorrowFajr.getDate() + 1);
  tomorrowFajr.setHours(fajr.hours, fajr.minutes, 0, 0);

  return {
    name: "الفجر",
    key: "Fajr",
    date: tomorrowFajr,
    time: times.Fajr,
  };
}

function getDateKey(date: Date) {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

export default function HomeScreen() {
  const router = useRouter();

  const [prayerTimes, setPrayerTimes] =
    useState<PrayerTimes | null>(null);

  const [locationName, setLocationName] =
    useState("جاري تحديد موقعك...");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [now, setNow] = useState(new Date());

  const loadPrayerTimes = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const location = await getCurrentLocation();

      setLocationName(`${location.city}، مصر`);

      const times = await getPrayerTimesForDate(
        new Date(),
        location.latitude,
        location.longitude
      );

      setPrayerTimes(times);
    } catch (err) {
      console.log("ATHAR prayer times error:", err);

      setError("تعذر تحديد موقعك أو تحميل المواقيت");
      setLocationName("تعذر تحديد الموقع");
      setPrayerTimes(null);
    } finally {
      setLoading(false);
    }
  }, []);

  // تحميل المواقيت عند فتح الصفحة
  useEffect(() => {
    loadPrayerTimes();
  }, [loadPrayerTimes]);

  // تحديث الساعة والعداد كل ثانية
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // تحديث المواقيت عند دخول يوم جديد
  useEffect(() => {
    let previousDate = getDateKey(new Date());

    const timer = setInterval(() => {
      const currentDate = getDateKey(new Date());

      if (currentDate !== previousDate) {
        previousDate = currentDate;
        loadPrayerTimes();
      }
    }, 60000);

    return () => clearInterval(timer);
  }, [loadPrayerTimes]);

  const nextPrayer = prayerTimes
    ? getNextPrayer(prayerTimes, now)
    : null;

  const remaining = nextPrayer
    ? Math.max(
        0,
        Math.floor(
          (nextPrayer.date.getTime() - now.getTime()) / 1000
        )
      )
    : 0;

  const hours = Math.floor(remaining / 3600);
  const minutes = Math.floor((remaining % 3600) / 60);
  const seconds = remaining % 60;

  const countdownText = [hours, minutes, seconds]
    .map((value) => String(value).padStart(2, "0"))
    .join(":");

  const hijriDate = new Intl.DateTimeFormat(
    "ar-SA-u-ca-islamic-umalqura",
    {
      day: "numeric",
      month: "long",
      year: "numeric",
    }
  ).format(now);

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <View>
              <Text style={styles.appName}>أثَر</Text>
              <Text style={styles.appEnglish}>ATHAR</Text>
            </View>

            <Pressable
              style={styles.settingsButton}
              onPress={() => router.push("/settings")}
            >
              <Text style={styles.settingsIcon}>⚙</Text>
            </Pressable>
          </View>

          <View style={styles.locationRow}>
            <Text style={styles.locationIcon}>⌖</Text>
            <Text style={styles.location}>
              {locationName}
            </Text>
          </View>
        </View>

        {/* Next Prayer */}
        <View style={styles.nextPrayer}>
          <Text style={styles.label}>الصلاة القادمة</Text>

          <Text style={styles.nextName}>
            {loading ? "..." : nextPrayer?.name ?? "--"}
          </Text>

          <Text style={styles.countdown}>
            {nextPrayer ? countdownText : "--:--:--"}
          </Text>

          <Text style={styles.label}>
            متبقي على الأذان
          </Text>

          {nextPrayer && (
            <View style={styles.nextTimeContainer}>
              <Text style={styles.nextTime}>
                موعد الصلاة
              </Text>

              <Text style={styles.nextTimeValue}>
                {formatPrayerTime(nextPrayer.time)}
              </Text>
            </View>
          )}
        </View>

        {/* Error */}
        {error ? (
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>{error}</Text>

            <Pressable
              style={styles.retryButton}
              onPress={loadPrayerTimes}
            >
              <Text style={styles.retryButtonText}>
                إعادة المحاولة
              </Text>
            </Pressable>
          </View>
        ) : null}

        {/* Hijri Calendar */}
        <Pressable
          style={styles.calendarCard}
          onPress={() => router.push("/calendar")}
        >
          <View style={styles.calendarIconContainer}>
            <Text style={styles.calendarIcon}>📅</Text>
          </View>

          <View style={styles.calendarInfo}>
            <Text style={styles.calendarTitle}>
              التقويم الهجري
            </Text>

            <Text style={styles.calendarDate}>
              {hijriDate}
            </Text>

            <Text style={styles.calendarSubtitle}>
              عرض التقويم والتواريخ
            </Text>
          </View>

          <Text style={styles.calendarArrow}>‹</Text>
        </Pressable>

        <Text style={styles.footer}>أثَر | ATHAR</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#071D18",
  },

  scrollContent: {
    padding: 20,
    paddingTop: 55,
    paddingBottom: 40,
  },

  header: {
    marginBottom: 35,
  },

  headerTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  appName: {
    color: "#E8C36A",
    fontSize: 34,
    fontWeight: "bold",
  },

  appEnglish: {
    color: "#A9B9AE",
    fontSize: 11,
    letterSpacing: 5,
    marginTop: 2,
  },

  settingsButton: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: "#102B25",
    borderWidth: 1,
    borderColor: "#294B3D",
    alignItems: "center",
    justifyContent: "center",
  },

  settingsIcon: {
    color: "#E8C36A",
    fontSize: 25,
  },

  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 18,
    gap: 7,
  },

  location: {
    color: "#A9B9AE",
    fontSize: 14,
  },

  locationIcon: {
    color: "#E8C36A",
    fontSize: 19,
  },

  nextPrayer: {
    backgroundColor: "#102B25",
    padding: 30,
    borderRadius: 24,
    alignItems: "center",
    marginBottom: 28,
    borderWidth: 1,
    borderColor: "#B99445",
  },

  label: {
    color: "#A9B9AE",
    fontSize: 14,
  },

  nextName: {
    color: "#F8F4E9",
    fontSize: 36,
    fontWeight: "bold",
    marginVertical: 15,
  },

  countdown: {
    color: "#E8C36A",
    fontSize: 38,
    fontWeight: "bold",
    marginBottom: 10,
    fontVariant: ["tabular-nums"],
  },

  nextTimeContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginTop: 18,
  },

  nextTime: {
    color: "#A9B9AE",
    fontSize: 13,
  },

  nextTimeValue: {
    color: "#E8C36A",
    fontSize: 14,
    fontWeight: "bold",
  },

  errorContainer: {
    backgroundColor: "#102B25",
    padding: 18,
    borderRadius: 15,
    alignItems: "center",
    marginBottom: 20,
  },

  errorText: {
    color: "#F1C6A8",
    textAlign: "center",
    marginBottom: 12,
  },

  retryButton: {
    backgroundColor: "#183D32",
    borderWidth: 1,
    borderColor: "#E8C36A",
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },

  retryButtonText: {
    color: "#E8C36A",
    fontSize: 14,
    fontWeight: "bold",
  },

  calendarCard: {
    backgroundColor: "#183D32",
    borderRadius: 18,
    padding: 18,
    marginTop: 8,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#B99445",
  },

  calendarIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: "#102B25",
    alignItems: "center",
    justifyContent: "center",
  },

  calendarIcon: {
    fontSize: 23,
  },

  calendarInfo: {
    flex: 1,
    marginLeft: 13,
  },

  calendarTitle: {
    color: "#F8F4E9",
    fontSize: 16,
    fontWeight: "bold",
  },

  calendarDate: {
    color: "#E8C36A",
    fontSize: 13,
    marginTop: 5,
  },

  calendarSubtitle: {
    color: "#A9B9AE",
    fontSize: 11,
    marginTop: 4,
  },

  calendarArrow: {
    color: "#E8C36A",
    fontSize: 27,
  },

  footer: {
    color: "#71877B",
    fontSize: 12,
    textAlign: "center",
    letterSpacing: 3,
    marginTop: 35,
  },
});
