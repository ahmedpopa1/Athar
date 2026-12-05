
import { useEffect } from "react";
import {
  DarkTheme,
  ThemeProvider,
  Stack,
} from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import * as Notifications from "expo-notifications";

import { AnimatedSplashOverlay } from "@/components/animated-icon";

void SplashScreen.preventAutoHideAsync();

// طريقة عرض الإشعارات أثناء فتح التطبيق
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export default function RootLayout() {
  useEffect(() => {
    const subscription =
      Notifications.addNotificationResponseReceivedListener(
        (response) => {
          const data = response.notification.request.content.data;

          if (data?.kind === "athar-prayer") {
            console.log("تم فتح إشعار الصلاة:", data.prayer);
          }
        }
      );

    return () => subscription.remove();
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
