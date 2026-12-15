
import { useEffect } from "react";
import {
  DarkTheme,
  ThemeProvider,
  Stack,
} from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import * as Notifications from "expo-notifications";
import { AppState, Platform } from "react-native";

import { AnimatedSplashOverlay } from "@/components/animated-icon";

import {
  getSavedLocation,
  refreshAndSaveLocation,
} from "@/services/prayerService";

import { getAdhanSettings } from "@/services/adhanSettings";

import {
  scheduleNextSevenDaysAdhanNotifications,
} from "@/services/notificationService";

// منع إخفاء شاشة البداية تلقائيًا
void SplashScreen.preventAutoHideAsync();

// منع تداخل عمليات التهيئة والجدولة
let initializationPromise: Promise<void> | null = null;

// إعداد طريقة عرض الإشعارات
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// ==============================
// تهيئة التطبيق وجدولة الأذان
// ==============================

async function initializeAtharInternal(): Promise<void> {
  if (Platform.OS === "web") return;

  try {
    console.log("ATHAR: Starting automatic setup...");

    // قراءة الإعدادات المحفوظة
    const settings = await getAdhanSettings();

    // استخدام الموقع المحفوظ أولًا
    let location = await getSavedLocation();

    // تحديد الموقع فقط لو مفيش موقع محفوظ
    if (!location) {
      console.log(
        "ATHAR: No saved location. Getting current location...",
      );

      try {
        location = await refreshAndSaveLocation();
      } catch (error) {
        console.warn("ATHAR: Could not get location:", error);
      }
    } else {
      console.log("ATHAR: Using saved location:", location.city);
    }

    if (!location) {
      console.warn(
        "ATHAR: No location available. Notification scheduling skipped.",
      );
      return;
    }

    // جدولة إشعارات الصلاة للأيام السبعة القادمة
    const count = await scheduleNextSevenDaysAdhanNotifications(
      settings,
      location,
    );

    console.log(
      `ATHAR: Successfully scheduled ${count} prayer notifications.`,
    );
  } catch (error) {
    console.error("ATHAR: Automatic setup failed:", error);
  }
}

// ==============================
// منع تداخل عمليات التهيئة
// ==============================

function initializeAthar(): Promise<void> {
  if (initializationPromise) {
    return initializationPromise;
  }

  initializationPromise = initializeAtharInternal().finally(() => {
    initializationPromise = null;
  });

  return initializationPromise;
}

// ==============================
// Root Layout
// ==============================

export default function RootLayout() {
  useEffect(() => {
    if (Platform.OS !== "web") {
      // الجدولة عند فتح التطبيق
      void initializeAthar();
    }

    // متابعة فتح إشعارات الصلاة
    const notificationSubscription =
      Notifications.addNotificationResponseReceivedListener(
        (response) => {
          const data = response.notification.request.content.data;

          if (data?.kind === "athar-prayer") {
            console.log(
              "ATHAR: Prayer notification opened:",
              data.prayer,
            );
          }
        },
      );

    // متابعة رجوع التطبيق من الخلفية
    let previousAppState = AppState.currentState;

    const appStateSubscription = AppState.addEventListener(
      "change",
      (nextAppState) => {
        const returnedToForeground =
          previousAppState !== "active" &&
          nextAppState === "active";

        previousAppState = nextAppState;

        if (returnedToForeground) {
          console.log(
            "ATHAR: App returned to foreground. Refreshing prayer schedule...",
          );

          void initializeAthar();
        }
      },
    );

    return () => {
      notificationSubscription.remove();
      appStateSubscription.remove();
    };
  }, []);

  return (
    <ThemeProvider value={DarkTheme}>
      <AnimatedSplashOverlay />

      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="settings" />
        <Stack.Screen name="calendar" />
      </Stack>
    </ThemeProvider>
  );
}
