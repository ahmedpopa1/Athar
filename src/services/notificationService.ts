
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

import {
  getCurrentLocation,
  getPrayerTimesForDate,
} from "./prayerService";

import type { AdhanSettings } from "./adhanSettings";

// ==============================
// إعدادات الإشعارات
// ==============================

const NOTIFICATION_SOURCE = "athar-adhan";
const OLD_NOTIFICATION_SOURCE = "nour-adhan";

const NOTIFICATION_CHANNEL_ID = "athar-adhan-v6";
const ADHAN_SOUND = "mishary_adhan.mp3";

type PrayerLocation = Awaited<ReturnType<typeof getCurrentLocation>>;

const PRAYER_NAMES: Record<keyof AdhanSettings, string> = {
  Fajr: "الفجر",
  Dhuhr: "الظهر",
  Asr: "العصر",
  Maghrib: "المغرب",
  Isha: "العشاء",
};

// ==============================
// تجهيز قناة الإشعارات والصلاحيات
// ==============================

async function requestNotificationPermission(): Promise<void> {
  if (Platform.OS === "web") {
    throw new Error("Notifications are not supported on web");
  }

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync(
      NOTIFICATION_CHANNEL_ID,
      {
        name: "تنبيهات أثَر - الأذان",
        description: "إشعارات مواقيت الصلاة مع صوت الأذان",
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        sound: ADHAN_SOUND,
      },
    );
  }

  let permission = await Notifications.getPermissionsAsync();

  if (!permission.granted) {
    permission = await Notifications.requestPermissionsAsync();
  }

  if (!permission.granted) {
    throw new Error("Notification permission not granted");
  }
}

// ==============================
// صلاحية التنبيهات الدقيقة Android
// ==============================

async function checkExactAlarmPermission(): Promise<void> {
  if (Platform.OS !== "android") {
    return;
  }

  const currentPermission =
    await Notifications.getExactAlarmPermissionsAsync();

  if (!currentPermission.granted && currentPermission.canAskAgain) {
    await Notifications.requestExactAlarmPermissionsAsync();
  }

  const finalPermission =
    await Notifications.getExactAlarmPermissionsAsync();

  if (!finalPermission.granted) {
    console.warn(
      "ATHAR: Exact alarm permission is not enabled. Prayer notifications may be delayed.",
    );
  } else {
    console.log("ATHAR: Exact alarm permission is enabled.");
  }
}

// ==============================
// تنسيق التاريخ المحلي
// ==============================

function getLocalDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

// ==============================
// تحويل وقت الصلاة إلى Date
// ==============================

function getPrayerDate(
  targetDate: Date,
  prayerTime: string,
): Date | null {
  const cleanTime = prayerTime.trim().split(" ")[0];
  const match = cleanTime.match(/^(\d{1,2}):(\d{2})$/);

  if (!match) {
    return null;
  }

  const hours = Number(match[1]);
  const minutes = Number(match[2]);

  if (
    !Number.isInteger(hours) ||
    !Number.isInteger(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return null;
  }

  const result = new Date(targetDate);
  result.setHours(hours, minutes, 0, 0);

  return result;
}

// ==============================
// إلغاء إشعارات الصلاة القديمة
// ==============================

async function cancelPreviousPrayerNotifications(
  keepIds: Set<string>,
): Promise<void> {
  const scheduled =
    await Notifications.getAllScheduledNotificationsAsync();

  for (const notification of scheduled) {
    const source = notification.content.data?.source;

    const isPrayerNotification =
      source === NOTIFICATION_SOURCE ||
      source === OLD_NOTIFICATION_SOURCE;

    if (
      isPrayerNotification &&
      !keepIds.has(notification.identifier)
    ) {
      await Notifications.cancelScheduledNotificationAsync(
        notification.identifier,
      );
    }
  }
}

// ==============================
// إلغاء إشعارات محددة
// ==============================

async function cancelNotificationsByIds(
  ids: string[],
): Promise<void> {
  for (const id of ids) {
    try {
      await Notifications.cancelScheduledNotificationAsync(id);
    } catch (error) {
      console.log("Could not cancel notification:", id, error);
    }
  }
}

// ==============================
// اختبار الإشعارات
// ==============================

export async function scheduleTestNotification(): Promise<string> {
  await requestNotificationPermission();

  const id = await Notifications.scheduleNotificationAsync({
    content: {
      title: "أثَر | ATHAR",
      body: "الإشعارات شغالة بنجاح 🤍",
      ...(Platform.OS === "android"
        ? { sound: ADHAN_SOUND }
        : {}),
      data: {
        source: "athar-test",
      },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 10,
      ...(Platform.OS === "android"
        ? { channelId: NOTIFICATION_CHANNEL_ID }
        : {}),
    },
  });

  console.log("ATHAR test notification scheduled:", id);

  return id;
}

// ==============================
// جدولة إشعارات الصلاة لمدة 7 أيام
// ==============================

export async function scheduleNextSevenDaysAdhanNotifications(
  settings: AdhanSettings,
  providedLocation?: PrayerLocation,
): Promise<number> {
  await requestNotificationPermission();
  await checkExactAlarmPermission();

  // استخدام الموقع المرسل إن كان متاحًا
  // وإلا يتم تحديد الموقع كالمعتاد
  const location = providedLocation ?? await getCurrentLocation();

  console.log("ATHAR location:", location.city);

  const now = new Date();

  const prayerKeys =
    Object.keys(PRAYER_NAMES) as (keyof AdhanSettings)[];

  const notificationsToSchedule: {
    key: keyof AdhanSettings;
    prayerDate: Date;
    date: string;
  }[] = [];

  // تجهيز مواعيد الأيام السبعة القادمة
  for (let day = 0; day < 7; day++) {
    const targetDate = new Date(now);

    targetDate.setDate(now.getDate() + day);
    targetDate.setHours(0, 0, 0, 0);

    const times = await getPrayerTimesForDate(
      targetDate,
      location.latitude,
      location.longitude,
    );

    for (const key of prayerKeys) {
      if (!settings[key]) {
        continue;
      }

      const prayerTime = times[key];

      if (!prayerTime) {
        console.log("Missing prayer time:", key, targetDate);
        continue;
      }

      const prayerDate = getPrayerDate(targetDate, prayerTime);

      if (!prayerDate) {
        console.log("Invalid prayer time:", key, prayerTime);
        continue;
      }

      if (prayerDate.getTime() <= Date.now()) {
        continue;
      }

      notificationsToSchedule.push({
        key,
        prayerDate,
        date: getLocalDateString(targetDate),
      });
    }
  }

  // تسجيل الإشعارات الجديدة أولًا
  const newNotificationIds: string[] = [];

  try {
    for (const item of notificationsToSchedule) {
      const prayerName = PRAYER_NAMES[item.key];

      const id = await Notifications.scheduleNotificationAsync({
        content: {
          title: `حان وقت صلاة ${prayerName}`,
          body: `حان الآن وقت صلاة ${prayerName} في ${location.city}`,
          ...(Platform.OS === "android"
            ? { sound: ADHAN_SOUND }
            : {}),
          data: {
            source: NOTIFICATION_SOURCE,
            prayer: item.key,
            date: item.date,
            city: location.city,
          },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: item.prayerDate,
          ...(Platform.OS === "android"
            ? { channelId: NOTIFICATION_CHANNEL_ID }
            : {}),
        },
      });

      newNotificationIds.push(id);
    }

    // التأكد من تسجيل الإشعارات
    const scheduled =
      await Notifications.getAllScheduledNotificationsAsync();

    const registeredIds = new Set(
      scheduled.map((notification) => notification.identifier),
    );

    const allRegistered = newNotificationIds.every((id) =>
      registeredIds.has(id),
    );

    if (!allRegistered) {
      throw new Error("Some notifications were not registered");
    }

    // حذف الجدولة القديمة بعد نجاح الجديدة
    await cancelPreviousPrayerNotifications(
      new Set(newNotificationIds),
    );

    console.log("ATHAR schedule completed:", {
      city: location.city,
      prepared: notificationsToSchedule.length,
      registered: newNotificationIds.length,
    });

    return newNotificationIds.length;
  } catch (error) {
    // حذف الإشعارات الجديدة لو الجدولة فشلت
    await cancelNotificationsByIds(newNotificationIds);

    console.log("ATHAR scheduling failed:", error);

    throw error;
  }
}
