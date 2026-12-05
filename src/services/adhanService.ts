import { createAudioPlayer } from "expo-audio";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

import { getPrayerTimesForDate, type PrayerTimes } from "./prayerService";

// ==============================
// إعدادات صوت الأذان
// ==============================

let adhanPlayer: ReturnType<typeof createAudioPlayer> | null = null;
let isPlaying = false;

function getAdhanPlayer() {
  if (Platform.OS === "web") return null;

  if (!adhanPlayer) {
    adhanPlayer = createAudioPlayer(
      require("../assets/sounds/mishary-adhan.mp3"),
    );

    adhanPlayer.addListener("playbackStatusUpdate", (status) => {
      isPlaying = status.playing;
    });
  }

  return adhanPlayer;
}

export function playAdhan() {
  const player = getAdhanPlayer();

  if (!player) return;

  player.seekTo(0);
  player.play();
  isPlaying = true;
}

export function stopAdhan() {
  if (!adhanPlayer) return;

  adhanPlayer.pause();
  adhanPlayer.seekTo(0);
  isPlaying = false;
}

export function isAdhanPlaying() {
  return isPlaying;
}

// ==============================
// إعدادات إشعارات الصلاة
// ==============================

const PRAYER_CHANNEL_ID = "athar-prayer-times-v2";

const PRAYERS = [
  { key: "Fajr", name: "الفجر" },
  { key: "Dhuhr", name: "الظهر" },
  { key: "Asr", name: "العصر" },
  { key: "Maghrib", name: "المغرب" },
  { key: "Isha", name: "العشاء" },
] as const;

// ==============================
// طلب إذن الإشعارات
// ==============================

export async function prepareNotifications(): Promise<boolean> {
  if (Platform.OS === "web") {
    return false;
  }

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync(PRAYER_CHANNEL_ID, {
      name: "مواقيت الصلاة",
      description: "تنبيهات دخول أوقات الصلاة",
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
    });
  }

  let permission = await Notifications.getPermissionsAsync();

  if (!permission.granted) {
    permission = await Notifications.requestPermissionsAsync();
  }

  return permission.granted;
}

// ==============================
// إلغاء إشعارات الصلاة القديمة
// ==============================

export async function cancelPrayerNotifications() {
  if (Platform.OS === "web") return;

  const scheduled = await Notifications.getAllScheduledNotificationsAsync();

  const prayerNotifications = scheduled.filter(
    (notification) => notification.content.data?.kind === "athar-prayer",
  );

  await Promise.all(
    prayerNotifications.map((notification) =>
      Notifications.cancelScheduledNotificationAsync(notification.identifier),
    ),
  );
}

// ==============================
// تحويل وقت الصلاة إلى Date
// ==============================

function getPrayerDate(date: Date, time: string) {
  const match = time.match(/^(\d{1,2}):(\d{2})/);

  if (!match) {
    throw new Error(`صيغة وقت الصلاة غير صحيحة: ${time}`);
  }

  const hour = Number(match[1]);
  const minute = Number(match[2]);

  const prayerDate = new Date(date);
  prayerDate.setHours(hour, minute, 0, 0);

  return prayerDate;
}

// ==============================
// جدولة إشعارات الصلاة
// ==============================

export async function schedulePrayerNotifications(
  latitude: number,
  longitude: number,
  days = 7,
): Promise<number> {
  if (Platform.OS === "web") return 0;

  const permitted = await prepareNotifications();

  if (!permitted) {
    throw new Error("لم يتم السماح للتطبيق بإرسال الإشعارات");
  }

  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    throw new Error("إحداثيات الموقع غير صحيحة");
  }

  const notificationsToSchedule: {
    name: string;
    date: Date;
    key: string;
  }[] = [];

  const now = new Date();

  // تجهيز مواعيد الأيام القادمة
  for (let day = 0; day < days; day++) {
    const date = new Date();
    date.setDate(date.getDate() + day);

    const timings: PrayerTimes = await getPrayerTimesForDate(
      date,
      latitude,
      longitude,
    );

    for (const prayer of PRAYERS) {
      const prayerDate = getPrayerDate(date, timings[prayer.key]);

      if (prayerDate.getTime() <= now.getTime()) {
        continue;
      }

      notificationsToSchedule.push({
        name: prayer.name,
        date: prayerDate,
        key: prayer.key,
      });
    }
  }

  // حذف الإشعارات القديمة
  await cancelPrayerNotifications();

  // إنشاء الإشعارات الجديدة
  for (const prayer of notificationsToSchedule) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: `حان الآن موعد صلاة ${prayer.name}`,
        body: "حيّ على الصلاة 🤍",
        data: {
          kind: "athar-prayer",
          prayer: prayer.key,
        },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: prayer.date,
        channelId: PRAYER_CHANNEL_ID,
      },
    });
  }

  console.log(`ATHAR: تم جدولة ${notificationsToSchedule.length} إشعار`);

  return notificationsToSchedule.length;
}
export async function testNotification(): Promise<void> {
  if (Platform.OS === "web") {
    throw new Error("اختبار الإشعارات متاح على الموبايل فقط");
  }

  const permitted = await prepareNotifications();

  if (!permitted) {
    throw new Error("اسمح للتطبيق بإرسال الإشعارات أولاً");
  }

  await Notifications.scheduleNotificationAsync({
    content: {
      title: "أثَر 🤍",
      body: "الإشعارات شغالة بنجاح!",
      data: {
        kind: "athar-test",
      },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 60,
    },
  });

  console.log("ATHAR: Test notification scheduled");
}