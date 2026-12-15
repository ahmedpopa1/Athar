
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import {
  getAvailableLocation,
  getPrayerTimesForDate,
  type PrayerTimes,
} from "../../services/prayerService";

const prayerList = [
  { name: "الفجر", key: "Fajr", icon: "☀" },
  { name: "الشروق", key: "Sunrise", icon: "🌅" },
  { name: "الظهر", key: "Dhuhr", icon: "☀" },
  { name: "العصر", key: "Asr", icon: "☀" },
  { name: "المغرب", key: "Maghrib", icon: "🌇" },
  { name: "العشاء", key: "Isha", icon: "☾" },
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

function parsePrayerDate(time: string, baseDate: Date) {
  const parsed = parsePrayerTime(time);

  if (!parsed) return null;

  const date = new Date(baseDate);

  date.setHours(parsed.hours, parsed.minutes, 0, 0);

  return date;
}

function formatTime(time?: string) {
  const parsed = parsePrayerTime(time);

  if (!parsed) return "--:--";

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
    if (prayer.key === "Sunrise") continue;

    const time = times[prayer.key as keyof PrayerTimes];

    if (!time) continue;

    const prayerDate = parsePrayerDate(time, now);

    if (!prayerDate) continue;

    if (prayerDate.getTime() > now.getTime()) {
      return {
        ...prayer,
        date: prayerDate,
      };
    }
  }

  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const tomorrowFajr = parsePrayerDate(
    times.Fajr,
    tomorrow,
  );

  if (!tomorrowFajr) return null;

  return {
    name: "الفجر",
    key: "Fajr",
    icon: "☀",
    date: tomorrowFajr,
  };
}

function getDateKey(date: Date) {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

export default function PrayerTimesScreen() {
  const [times, setTimes] = useState<PrayerTimes | null>(null);
  const [city, setCity] = useState("جاري تحديد الموقع...");
  const [now, setNow] = useState(new Date());
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const mountedRef = useRef(false);
  const requestIdRef = useRef(0);

  const loadTimes = useCallback(async () => {
    const requestId = ++requestIdRef.current;

    setLoading(true);
    setError("");

    try {
      const location = await getAvailableLocation();

      const result = await getPrayerTimesForDate(
        new Date(),
        location.latitude,
        location.longitude,
      );

      // تجاهل أي طلب قديم أو نتيجة بعد مغادرة الشاشة
      if (
        !mountedRef.current ||
        requestId !== requestIdRef.current
      ) {
        return;
      }

      setCity(`${location.city}، مصر`);
      setTimes(result);

      console.log("ATHAR: Prayer times loaded successfully");
    } catch (err) {
      console.log("ATHAR prayer times error:", err);

      if (
        !mountedRef.current ||
        requestId !== requestIdRef.current
      ) {
        return;
      }

      setError("تعذر تحميل المواقيت. تأكد من الموقع والإنترنت.");
    } finally {
      if (
        mountedRef.current &&
        requestId === requestIdRef.current
      ) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  // تحميل المواقيت عند فتح الصفحة
  useEffect(() => {
    mountedRef.current = true;

    const loadTimer = setTimeout(() => {
      void loadTimes();
    }, 0);

    const clockTimer = setInterval(() => {
      setNow(new Date());
    }, 1000);

    return () => {
      mountedRef.current = false;
      requestIdRef.current += 1;

      clearTimeout(loadTimer);
      clearInterval(clockTimer);
    };
  }, [loadTimes]);

  // تحديث المواقيت عند دخول يوم جديد
  useEffect(() => {
    let previousDate = getDateKey(new Date());

    const dateTimer = setInterval(() => {
      const currentDate = getDateKey(new Date());

      if (currentDate !== previousDate) {
        previousDate = currentDate;
        void loadTimes();
      }
    }, 60000);

    return () => clearInterval(dateTimer);
  }, [loadTimes]);

  const onRefresh = () => {
    setRefreshing(true);
    void loadTimes();
  };

  const onRetry = () => {
    void loadTimes();
  };

  const nextPrayer = times
    ? getNextPrayer(times, now)
    : null;

  const remaining = nextPrayer
    ? Math.max(
        0,
        Math.floor(
          (nextPrayer.date.getTime() - now.getTime()) / 1000,
        ),
      )
    : 0;

  const countdown = [
    Math.floor(remaining / 3600),
    Math.floor((remaining % 3600) / 60),
    remaining % 60,
  ]
    .map((value) => String(value).padStart(2, "0"))
    .join(":");

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#E8C36A"
          />
        }
        contentContainerStyle={styles.content}
      >
        <View style={styles.header}>
          <Text style={styles.headerIcon}>☾</Text>

          <Text style={styles.title}>
            مواقيت الصلاة
          </Text>

          <Text style={styles.subtitle}>
            {city}
          </Text>
        </View>

        {/* Next Prayer */}
        <View style={styles.nextCard}>
          <Text style={styles.muted}>
            الصلاة القادمة
          </Text>

          <Text style={styles.nextName}>
            {loading ? "..." : nextPrayer?.name ?? "--"}
          </Text>

          <Text style={styles.countdown}>
            {nextPrayer ? countdown : "--:--:--"}
          </Text>

          <Text style={styles.muted}>
            الوقت المتبقي للأذان
          </Text>

          {nextPrayer && (
            <Text style={styles.nextTime}>
              موعد الصلاة:{" "}
              {formatTime(
                times?.[
                  nextPrayer.key as keyof PrayerTimes
                ],
              )}
            </Text>
          )}
        </View>

        {/* Prayer List */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            صلوات اليوم
          </Text>

          <Text style={styles.sectionHint}>
            حسب موقعك الحالي
          </Text>
        </View>

        {loading ? (
          <ActivityIndicator
            size="large"
            color="#E8C36A"
            style={styles.loader}
          />
        ) : error ? (
          <View style={styles.errorCard}>
            <Text style={styles.errorText}>
              {error}
            </Text>

            <Pressable
              style={styles.retryButton}
              onPress={onRetry}
            >
              <Text style={styles.retryText}>
                إعادة المحاولة
              </Text>
            </Pressable>
          </View>
        ) : (
          prayerList.map((prayer) => {
            const isNext = nextPrayer?.key === prayer.key;

            return (
              <View
                key={prayer.key}
                style={[
                  styles.prayerCard,
                  isNext && styles.activePrayer,
                ]}
              >
                <View style={styles.prayerInfo}>
                  <Text style={styles.prayerIcon}>
                    {prayer.icon}
                  </Text>

                  <Text
                    style={[
                      styles.prayerName,
                      isNext && styles.activeText,
                    ]}
                  >
                    {prayer.name}
                  </Text>
                </View>

                <View style={styles.timeInfo}>
                  {isNext && (
                    <Text style={styles.nextBadge}>
                      القادمة
                    </Text>
                  )}

                  <Text
                    style={[
                      styles.prayerTime,
                      isNext && styles.activeText,
                    ]}
                  >
                    {formatTime(
                      times?.[
                        prayer.key as keyof PrayerTimes
                      ],
                    )}
                  </Text>
                </View>
              </View>
            );
          })
        )}

        <Pressable
          style={styles.refreshButton}
          onPress={onRefresh}
          disabled={refreshing}
        >
          <Text style={styles.refreshButtonText}>
            ↻ تحديث الموقع والمواقيت
          </Text>
        </Pressable>

        <Text style={styles.footer}>
          أثَر | ATHAR
        </Text>

        <Text style={styles.developer}>
          Developed by Ahmed Mahmoud
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#071D18",
  },

  content: {
    padding: 20,
    paddingTop: 55,
    paddingBottom: 35,
  },

  header: {
    alignItems: "center",
    marginBottom: 28,
  },

  headerIcon: {
    color: "#E8C36A",
    fontSize: 42,
    marginBottom: 5,
  },

  title: {
    color: "#F2D58A",
    fontSize: 27,
    fontWeight: "bold",
  },

  subtitle: {
    color: "#A7B6AD",
    fontSize: 14,
    marginTop: 9,
  },

  nextCard: {
    backgroundColor: "#12382D",
    borderWidth: 1,
    borderColor: "#B99445",
    borderRadius: 24,
    padding: 25,
    alignItems: "center",
    marginBottom: 32,
  },

  muted: {
    color: "#C0CFC5",
    fontSize: 14,
  },

  nextName: {
    color: "#F2D58A",
    fontSize: 35,
    fontWeight: "bold",
    marginVertical: 10,
  },

  countdown: {
    color: "#FFFFFF",
    fontSize: 36,
    fontWeight: "bold",
    marginVertical: 8,
    fontVariant: ["tabular-nums"],
  },

  nextTime: {
    color: "#E8C36A",
    marginTop: 15,
    fontSize: 14,
  },

  sectionHeader: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 15,
  },

  sectionTitle: {
    color: "#F2D58A",
    fontSize: 21,
    fontWeight: "bold",
  },

  sectionHint: {
    color: "#82988C",
    fontSize: 12,
  },

  prayerCard: {
    backgroundColor: "#102B25",
    borderWidth: 1,
    borderColor: "#25483A",
    borderRadius: 16,
    padding: 18,
    marginBottom: 11,
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
  },

  activePrayer: {
    backgroundColor: "#29452F",
    borderColor: "#E8C36A",
    borderWidth: 1.5,
  },

  prayerInfo: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 12,
  },

  prayerIcon: {
    fontSize: 22,
  },

  prayerName: {
    color: "#F1F1E8",
    fontSize: 17,
    fontWeight: "600",
  },

  timeInfo: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 9,
  },

  prayerTime: {
    color: "#E8C36A",
    fontSize: 17,
    fontWeight: "bold",
  },

  activeText: {
    color: "#F5D889",
  },

  nextBadge: {
    color: "#071D18",
    backgroundColor: "#E8C36A",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    fontSize: 10,
    fontWeight: "bold",
  },

  loader: {
    marginVertical: 40,
  },

  errorCard: {
    backgroundColor: "#102B25",
    padding: 20,
    borderRadius: 16,
    alignItems: "center",
  },

  errorText: {
    color: "#F1C6A8",
    textAlign: "center",
  },

  retryButton: {
    backgroundColor: "#B99445",
    padding: 12,
    borderRadius: 10,
    marginTop: 15,
  },

  retryText: {
    color: "#071D18",
    fontWeight: "bold",
  },

  refreshButton: {
    backgroundColor: "#B99445",
    padding: 16,
    borderRadius: 15,
    alignItems: "center",
    marginTop: 22,
  },

  refreshButtonText: {
    color: "#071D18",
    fontSize: 15,
    fontWeight: "bold",
  },

  footer: {
    color: "#82988C",
    textAlign: "center",
    marginTop: 30,
    letterSpacing: 4,
  },

  developer: {
    color: "#71877B",
    textAlign: "center",
    fontSize: 11,
    marginTop: 8,
    letterSpacing: 1,
  },
});
