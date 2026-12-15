
import AsyncStorage from "@react-native-async-storage/async-storage";

export type AdhanSettings = {
  Fajr: boolean;
  Dhuhr: boolean;
  Asr: boolean;
  Maghrib: boolean;
  Isha: boolean;
};

const SETTINGS_KEY = "NOUR_ADHAN_SETTINGS";

export const defaultSettings: AdhanSettings = {
  Fajr: true,
  Dhuhr: true,
  Asr: true,
  Maghrib: true,
  Isha: true,
};

// قراءة إعدادات الأذان المحفوظة
export async function getAdhanSettings(): Promise<AdhanSettings> {
  try {
    const saved = await AsyncStorage.getItem(SETTINGS_KEY);

    if (!saved) {
      return { ...defaultSettings };
    }

    const parsed = JSON.parse(saved);

    return {
      Fajr:
        typeof parsed.Fajr === "boolean"
          ? parsed.Fajr
          : defaultSettings.Fajr,
      Dhuhr:
        typeof parsed.Dhuhr === "boolean"
          ? parsed.Dhuhr
          : defaultSettings.Dhuhr,
      Asr:
        typeof parsed.Asr === "boolean"
          ? parsed.Asr
          : defaultSettings.Asr,
      Maghrib:
        typeof parsed.Maghrib === "boolean"
          ? parsed.Maghrib
          : defaultSettings.Maghrib,
      Isha:
        typeof parsed.Isha === "boolean"
          ? parsed.Isha
          : defaultSettings.Isha,
    };
  } catch (error) {
    console.log("ATHAR: Could not load adhan settings:", error);
    return { ...defaultSettings };
  }
}

// حفظ إعدادات الأذان
export async function saveAdhanSettings(
  settings: AdhanSettings,
): Promise<void> {
  await AsyncStorage.setItem(
    SETTINGS_KEY,
    JSON.stringify(settings),
  );
}
