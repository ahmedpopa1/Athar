
import * as Notifications from "expo-notifications";
import { AndroidImportance } from "expo-notifications";
import { Platform } from "react-native";

import {
  getSavedLocation,
  refreshAndSaveLocation,
  getPrayerTimesForDate,
} from "./prayerService";

import type { CurrentLocation } from "./prayerService";
import type { AdhanSettings } from "./adhanSettings";

// ==============================
// إعدادات الإشعارات
// ==============================

const NOTIFICATION_SOURCE = "athar-adhan";
const OLD_NOTIFICATION_SOURCE = "nour-adhan";

const NOTIFICATION_CHANNEL_ID = "athar-adhan-v6";
const ADHAN_SOUND = "mishary_adhan.mp3";

const SCHEDULE_DAYS = 7;

const PRAYER_NAMES: Record<keyof AdhanSettings, string> = {
  Fajr: "الفجر",
  Dhuhr: "الظهر",
  Asr: "العصر",
  Maghrib: "المغرب",
  Isha: "العشاء",
};

// ==============================
// الصلاحيات والقناة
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
        importance: AndroidImportance.MAX,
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
// صلاحية التنبيهات الدقيقة
// ==============================

async function checkExactAlarmPermission(): Promise<void> {
  if (Platform.OS !== "android") return;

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
// تنسيق التاريخ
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

  if (!match) return null;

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
// إلغاء الإشعارات القديمة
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
      body: "الإشعارات شغالة بنجاح",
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
// الجدولة الداخلية
// ==============================

async function scheduleNextSevenDaysAdhanNotificationsInternal(
  settings: AdhanSettings,
  providedLocation?: CurrentLocation,
): Promise<number> {
  await requestNotificationPermission();
  await checkExactAlarmPermission();

  let location = providedLocation ?? await getSavedLocation();

  if (!location) {
    location = await refreshAndSaveLocation();
  }

  if (
    !Number.isFinite(location.latitude) ||
    !Number.isFinite(location.longitude)
  ) {
    throw new Error("ATHAR: Invalid location coordinates");
  }

  console.log("ATHAR location:", location.city);

  const now = new Date();
  const nowTime = now.getTime();

  const prayerKeys =
    Object.keys(PRAYER_NAMES) as (keyof AdhanSettings)[];

  const notificationsToSchedule: {
    key: keyof AdhanSettings;
    prayerDate: Date;
    date: string;
  }[] = [];

  // تجهيز الأيام السبعة القادمة
  for (let day = 0; day < SCHEDULE_DAYS; day++) {
    const targetDate = new Date(now);

    targetDate.setDate(now.getDate() + day);
    targetDate.setHours(0, 0, 0, 0);

    const times = await getPrayerTimesForDate(
      targetDate,
      location.latitude,
      location.longitude,
    );

    for (const key of prayerKeys) {
      if (!settings[key]) continue;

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

      if (prayerDate.getTime() <= nowTime) continue;

      notificationsToSchedule.push({
        key,
        prayerDate,
        date: getLocalDateString(targetDate),
      });
    }
  }

  // تسجيل الإشعارات الجديدة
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
            kind: "athar-prayer",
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

    // التأكد من تسجيل جميع الإشعارات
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
    await cancelNotificationsByIds(newNotificationIds);

    console.log("ATHAR scheduling failed:", error);

    throw error;
  }
}

// ==============================
// منع تداخل عمليات الجدولة
// ==============================

let schedulingQueue: Promise<void> = Promise.resolve();

export function scheduleNextSevenDaysAdhanNotifications(
  settings: AdhanSettings,
  providedLocation?: CurrentLocation,
): Promise<number> {
  const task = schedulingQueue.then(() =>
    scheduleNextSevenDaysAdhanNotificationsInternal(
      settings,
      providedLocation,
    ),
  );

  schedulingQueue = task.then(
    () => undefined,
    () => undefined,
  );

  return task;
}
