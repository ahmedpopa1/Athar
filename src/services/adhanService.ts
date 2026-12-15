
import { createAudioPlayer, setAudioModeAsync } from "expo-audio";
import * as Notifications from "expo-notifications";
import { AndroidImportance } from "expo-notifications";
import { Platform } from "react-native";

// ==============================
// إعدادات صوت الأذان
// ==============================

let adhanPlayer: ReturnType<typeof createAudioPlayer> | null = null;
let isPlaying = false;

function getAdhanPlayer() {
  if (Platform.OS === "web") return null;

  if (!adhanPlayer) {
    adhanPlayer = createAudioPlayer(
      require("../assets/sounds/mishary_adhan.mp3"),
    );

    adhanPlayer.addListener("playbackStatusUpdate", (status) => {
      isPlaying = status.playing;
    });
  }

  return adhanPlayer;
}

// ==============================
// تشغيل الأذان يدويًا
// ==============================

export async function playAdhan(): Promise<void> {
  const player = getAdhanPlayer();

  if (!player) return;

  try {
    await setAudioModeAsync({
      playsInSilentMode: true,
      interruptionMode: "doNotMixPersistent",
    });

    player.setActiveForLockScreen(
      true,
      {
        title: "الأذان",
        artist: "مشاري العفاسي",
      },
      {
        showSeekForward: false,
        showSeekBackward: false,
        showNextTrack: false,
        showPreviousTrack: false,
      },
    );

    await player.seekTo(0);
    player.play();

    isPlaying = true;
  } catch (error) {
    console.error("ATHAR: Failed to play adhan:", error);
    throw error;
  }
}

// ==============================
// إيقاف الأذان
// ==============================

export function stopAdhan(): void {
  if (!adhanPlayer) return;

  try {
    adhanPlayer.pause();
    void adhanPlayer.seekTo(0);
    adhanPlayer.clearLockScreenControls();

    isPlaying = false;
  } catch (error) {
    console.error("ATHAR: Failed to stop adhan:", error);
  }
}

// ==============================
// حالة تشغيل الأذان
// ==============================

export function isAdhanPlaying(): boolean {
  return isPlaying;
}

// ==============================
// تجهيز الإشعارات
// ==============================

export async function prepareNotifications(): Promise<boolean> {
  if (Platform.OS === "web") {
    return false;
  }

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync(
      "athar-test-notifications",
      {
        name: "اختبار الإشعارات",
        description: "إشعارات اختبار تطبيق أثَر",
        importance: AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
      },
    );
  }

  let permission = await Notifications.getPermissionsAsync();

  if (!permission.granted) {
    permission = await Notifications.requestPermissionsAsync();
  }

  return permission.granted;
}

// ==============================
// اختبار الإشعارات
// ==============================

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
      ...(Platform.OS === "android"
        ? { channelId: "athar-test-notifications" }
        : {}),
    },
  });

  console.log("ATHAR: Test notification scheduled");
}
