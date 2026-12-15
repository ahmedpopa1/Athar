
import React, { useEffect, useRef, useState } from "react";

import {
  View,
  Text,
  StyleSheet,
  Switch,
  ScrollView,
  ActivityIndicator,
} from "react-native";

import {
  AdhanSettings,
  defaultSettings,
  getAdhanSettings,
  saveAdhanSettings,
} from "../services/adhanSettings";

import { getAvailableLocation } from "../services/prayerService";

import {
  scheduleNextSevenDaysAdhanNotifications,
} from "../services/notificationService";

const prayerList = [
  { key: "Fajr", name: "الفجر", icon: "☀" },
  { key: "Dhuhr", name: "الظهر", icon: "☀" },
  { key: "Asr", name: "العصر", icon: "🌤" },
  { key: "Maghrib", name: "المغرب", icon: "🌅" },
  { key: "Isha", name: "العشاء", icon: "☾" },
] as const;

const prayerArabicNames: Record<keyof AdhanSettings, string> = {
  Fajr: "الفجر",
  Dhuhr: "الظهر",
  Asr: "العصر",
  Maghrib: "المغرب",
  Isha: "العشاء",
};

export default function SettingsScreen() {
  const [settings, setSettings] =
    useState<AdhanSettings>(defaultSettings);

  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [message, setMessage] = useState("");
  const [locationName, setLocationName] =
    useState("جاري تحميل الموقع...");

  const settingsRef = useRef<AdhanSettings>(defaultSettings);
  const changeIdRef = useRef(0);
  const workQueueRef = useRef<Promise<void>>(Promise.resolve());
  const mountedRef = useRef(true);

  // ==============================
  // حفظ الإعدادات وتحديث الجدولة
  // ==============================

  function queueSettingsUpdate(changeId: number) {
    workQueueRef.current = workQueueRef.current
      .then(async () => {
        // تجاهل العمليات التي استبدلها تغيير أحدث
        if (changeId !== changeIdRef.current) return;

        const latestSettings = { ...settingsRef.current };

        await saveAdhanSettings(latestSettings);

        // لو المستخدم غيّر إعدادًا أثناء الحفظ
        if (changeId !== changeIdRef.current) return;

        if (mountedRef.current) {
          setMessage("تم حفظ الإعدادات، جاري تحديث الإشعارات...");
        }

        const location = await getAvailableLocation();

        if (changeId !== changeIdRef.current) return;

        const count =
          await scheduleNextSevenDaysAdhanNotifications(
            latestSettings,
            location,
          );

        if (changeId === changeIdRef.current && mountedRef.current) {
          setMessage(
            `تم تحديث الإعدادات بنجاح. الإشعارات المجدولة: ${count}`,
          );
          setUpdating(false);
        }
      })
      .catch((error) => {
        console.error("ATHAR settings update error:", error);

        if (changeId === changeIdRef.current && mountedRef.current) {
          setMessage(
            "تم حفظ الإعدادات، لكن تعذر تحديث الإشعارات. حاول مرة أخرى.",
          );
          setUpdating(false);
        }
      });
  }

  // ==============================
  // تحميل الإعدادات والموقع
  // ==============================

  useEffect(() => {
    mountedRef.current = true;

    async function loadSettings() {
      try {
        const [saved, location] = await Promise.all([
          getAdhanSettings(),
          getAvailableLocation().catch(() => null),
        ]);

        if (!mountedRef.current) return;

        settingsRef.current = saved;
        setSettings(saved);

        setLocationName(
          location
            ? `${location.city}، مصر`
            : "لم يتم تحديد الموقع بعد",
        );
      } catch (error) {
        console.error("ATHAR settings loading error:", error);

        if (mountedRef.current) {
          setMessage("تعذر تحميل الإعدادات");
        }
      } finally {
        if (mountedRef.current) {
          setLoading(false);
        }
      }
    }

    void loadSettings();

    return () => {
      mountedRef.current = false;
    };
  }, []);

  // ==============================
  // تشغيل أو إيقاف إشعار صلاة
  // ==============================

  function togglePrayer(
    key: keyof AdhanSettings,
    value: boolean,
  ) {
    const updated: AdhanSettings = {
      ...settingsRef.current,
      [key]: value,
    };

    settingsRef.current = updated;
    setSettings(updated);

    const changeId = ++changeIdRef.current;

    const action = value ? "تفعيل" : "إيقاف";

    setUpdating(true);

    setMessage(
      `تم ${action} إشعار صلاة ${prayerArabicNames[key]}، جاري التحديث...`,
    );

    queueSettingsUpdate(changeId);
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Text style={styles.moon}>☾</Text>

        <Text style={styles.title}>الإعدادات</Text>

        <Text style={styles.subtitle}>
          خصص تجربة أثَر كما تحب
        </Text>
      </View>

      <Text style={styles.sectionTitle}>
        الموقع الجغرافي
      </Text>

      <View style={styles.locationCard}>
        <Text style={styles.locationIcon}>⌖</Text>

        <Text style={styles.locationLabel}>
          آخر موقع محفوظ
        </Text>

        <Text style={styles.locationName}>
          {locationName}
        </Text>

        <Text style={styles.locationHint}>
          يتم استخدام آخر موقع محفوظ لحساب مواقيت الصلاة
        </Text>
      </View>

      <Text style={styles.sectionTitle}>
        إشعارات الأذان
      </Text>

      <Text style={styles.sectionDescription}>
        اختر الصلوات التي تريد تفعيل إشعاراتها
      </Text>

      {loading ? (
        <ActivityIndicator
          color="#E8C36A"
          size="large"
          style={styles.loader}
        />
      ) : (
        <>
          {prayerList.map((prayer) => (
            <View
              key={prayer.key}
              style={styles.prayerCard}
            >
              <View style={styles.prayerInfo}>
                <Text style={styles.prayerIcon}>
                  {prayer.icon}
                </Text>

                <Text style={styles.prayerName}>
                  {prayer.name}
                </Text>
              </View>

              <Switch
                value={settings[prayer.key]}
                onValueChange={(value) =>
                  togglePrayer(prayer.key, value)
                }
                trackColor={{
                  false: "#405047",
                  true: "#B99445",
                }}
                thumbColor="#FFFFFF"
                disabled={loading}
              />
            </View>
          ))}

          {!!message && (
            <View style={styles.messageCard}>
              {updating && (
                <ActivityIndicator
                  color="#E8C36A"
                  size="small"
                  style={styles.messageLoader}
                />
              )}

              <Text style={styles.message}>
                {message}
              </Text>
            </View>
          )}
        </>
      )}

      <View style={styles.footer}>
        <Text style={styles.footerName}>
          أثَر | ATHAR
        </Text>

        <Text style={styles.footerVersion}>
          الإصدار 1.0.0
        </Text>
      </View>
    </ScrollView>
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
    paddingBottom: 40,
  },
  header: {
    alignItems: "center",
    marginBottom: 32,
  },
  moon: {
    color: "#E8C36A",
    fontSize: 42,
    marginBottom: 8,
  },
  title: {
    color: "#F2D58A",
    fontSize: 29,
    fontWeight: "bold",
  },
  subtitle: {
    color: "#A7B6AD",
    fontSize: 14,
    marginTop: 8,
  },
  sectionTitle: {
    color: "#F2D58A",
    fontSize: 20,
    fontWeight: "bold",
    textAlign: "right",
    marginBottom: 13,
    marginTop: 10,
  },
  sectionDescription: {
    color: "#A7B6AD",
    textAlign: "right",
    fontSize: 13,
    marginBottom: 14,
  },
  locationCard: {
    backgroundColor: "#102B25",
    borderWidth: 1,
    borderColor: "#294B3D",
    padding: 20,
    borderRadius: 20,
    marginBottom: 25,
    alignItems: "center",
  },
  locationIcon: {
    color: "#E8C36A",
    fontSize: 28,
  },
  locationLabel: {
    color: "#A7B6AD",
    fontSize: 13,
    marginTop: 8,
  },
  locationName: {
    color: "#F2D58A",
    fontSize: 20,
    fontWeight: "bold",
    marginTop: 8,
  },
  locationHint: {
    color: "#A7B6AD",
    fontSize: 12,
    marginTop: 10,
    textAlign: "center",
  },
  prayerCard: {
    backgroundColor: "#102B25",
    borderWidth: 1,
    borderColor: "#294B3D",
    padding: 18,
    borderRadius: 16,
    marginBottom: 11,
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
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
  loader: {
    marginVertical: 35,
  },
  messageCard: {
    backgroundColor: "#102B25",
    padding: 15,
    borderRadius: 12,
    marginTop: 17,
    borderWidth: 1,
    borderColor: "#294B3D",
    alignItems: "center",
  },
  message: {
    color: "#E8C36A",
    fontSize: 14,
    textAlign: "center",
  },
  messageLoader: {
    marginBottom: 8,
  },
  footer: {
    alignItems: "center",
    marginTop: 38,
  },
  footerName: {
    color: "#D6B45F",
    fontSize: 17,
    fontWeight: "bold",
    letterSpacing: 3,
  },
  footerVersion: {
    color: "#71877B",
    fontSize: 11,
    marginTop: 7,
  },
});
