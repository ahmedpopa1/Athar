import { useEffect, useMemo, useState } from "react";

import {
  ActivityIndicator,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

type Ayah = {
  number: number;
  numberInSurah: number;
  text: string;
};

type Surah = {
  number: number;
  name: string;
  englishName: string;
  numberOfAyahs: number;
  revelationType: string;
  ayahs: Ayah[];
};

const COLORS = {
  background: "#071D18",
  card: "#102B25",
  cardLight: "#183D32",
  gold: "#E8C36A",
  goldDark: "#B99445",
  text: "#F8F4E9",
  muted: "#A9B9AE",
  border: "#294B3D",
};

export default function QuranScreen() {
  const [search, setSearch] = useState("");
  const [selectedSurah, setSelectedSurah] = useState<Surah | null>(null);
  const [fontSize, setFontSize] = useState(27);
  const [scrollKey, setScrollKey] = useState(0);

  const [surahs, setSurahs] = useState<Surah[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  // تحميل القرآن بعد انتهاء حركة الانتقال
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const data = require("../../../assets/data/quran.json") as {
          surahs: Surah[];
        };

        setSurahs(data.surahs);
        setLoadError(false);
      } catch (error) {
        console.error("Quran loading error:", error);
        setLoadError(true);
      } finally {
        setLoading(false);
      }
    }, 100);

    return () => clearTimeout(timer);
  }, []);

  const filteredSurahs = useMemo(() => {
    const value = search.trim();

    if (!value) return surahs;

    return surahs.filter(
      (surah) =>
        surah.name.includes(value) ||
        surah.englishName.toLowerCase().includes(value.toLowerCase()) ||
        String(surah.number).includes(value),
    );
  }, [search, surahs]);

  const openSurah = (surah: Surah) => {
    setSelectedSurah(surah);
    setScrollKey((previous) => previous + 1);
  };

  const closeSurah = () => {
    setSelectedSurah(null);
  };

  const changeSurah = (direction: number) => {
    if (!selectedSurah) return;

    const nextIndex = selectedSurah.number - 1 + direction;

    if (nextIndex < 0 || nextIndex >= surahs.length) return;

    setSelectedSurah(surahs[nextIndex]);
    setScrollKey((previous) => previous + 1);
  };

  // شاشة التحميل
  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <StatusBar barStyle="light-content" />

        <Text style={styles.loadingIcon}>۞</Text>

        <ActivityIndicator size="large" color={COLORS.gold} />

        <Text style={styles.loadingText}>جاري تحميل القرآن الكريم...</Text>
      </View>
    );
  }

  // في حالة حدوث خطأ أثناء تحميل الملف
  if (loadError || surahs.length === 0) {
    return (
      <View style={styles.loadingContainer}>
        <StatusBar barStyle="light-content" />

        <Text style={styles.loadingIcon}>۞</Text>

        <Text style={styles.loadingText}>تعذّر تحميل القرآن الكريم</Text>

        <TouchableOpacity
          style={styles.retryButton}
          onPress={() => {
            setLoading(true);
            setLoadError(false);

            try {
              const data = require("../../../assets/data/quran.json") as {
                surahs: Surah[];
              };

              setSurahs(data.surahs);
            } catch (error) {
              console.error(error);
              setLoadError(true);
            } finally {
              setLoading(false);
            }
          }}
        >
          <Text style={styles.retryText}>إعادة المحاولة</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // شاشة قراءة السورة
  if (selectedSurah) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="light-content" />

        <View style={styles.readerHeader}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={closeSurah}
            activeOpacity={0.7}
          >
            <Text style={styles.backButtonText}>→</Text>
          </TouchableOpacity>

          <View style={styles.readerHeaderTitle}>
            <Text style={styles.readerTitle}>القرآن الكريم</Text>

            <Text style={styles.readerSubtitle}>سورة {selectedSurah.name}</Text>
          </View>

          <View style={styles.headerSpacer} />
        </View>

        <View style={styles.fontControls}>
          <Text style={styles.fontLabel}>حجم الخط</Text>

          <TouchableOpacity
            style={styles.fontButton}
            onPress={() => setFontSize((size) => Math.max(20, size - 2))}
          >
            <Text style={styles.fontButtonText}>−</Text>
          </TouchableOpacity>

          <Text style={styles.fontSizeText}>{fontSize}</Text>

          <TouchableOpacity
            style={styles.fontButton}
            onPress={() => setFontSize((size) => Math.min(40, size + 2))}
          >
            <Text style={styles.fontButtonText}>+</Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          key={`${selectedSurah.number}-${scrollKey}`}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.readerContent}
        >
          <View style={styles.surahBanner}>
            <Text style={styles.surahBannerName}>
              سورة {selectedSurah.name}
            </Text>

            <Text style={styles.surahBannerInfo}>
              {selectedSurah.revelationType === "Meccan" ? "مكية" : "مدنية"}
              {"  •  "}
              {toArabicNumber(selectedSurah.ayahs.length)} آية
            </Text>
          </View>

          {selectedSurah.number !== 1 && selectedSurah.number !== 9 && (
            <Text style={styles.bismillah}>
              بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
            </Text>
          )}

          <View style={styles.ayahContainer}>
            {selectedSurah.ayahs.map((ayah) => (
              <Text
                key={ayah.number}
                style={[
                  styles.ayahText,
                  {
                    fontSize,
                    lineHeight: fontSize * 2.1,
                  },
                ]}
              >
                {ayah.text}
                {"  "}
                <Text style={styles.ayahNumber}>
                  ﴿{toArabicNumber(ayah.numberInSurah)}﴾
                </Text>
                {"  "}
              </Text>
            ))}
          </View>

          <View style={styles.surahNavigation}>
            <TouchableOpacity
              style={[
                styles.navigationButton,
                selectedSurah.number === 1 && styles.disabledButton,
              ]}
              disabled={selectedSurah.number === 1}
              onPress={() => changeSurah(-1)}
            >
              <Text style={styles.navigationText}>السورة السابقة</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.navigationButton,
                selectedSurah.number === 114 && styles.disabledButton,
              ]}
              disabled={selectedSurah.number === 114}
              onPress={() => changeSurah(1)}
            >
              <Text style={styles.navigationText}>السورة التالية</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </View>
    );
  }

  // قائمة السور
  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
      >
        <View style={styles.header}>
          <Text style={styles.headerEyebrow}>أَثَر • ATHAR</Text>

          <Text style={styles.pageTitle}>القرآن الكريم</Text>

          <Text style={styles.pageSubtitle}>اقرأ وتدبّر في كلام الله</Text>
        </View>

        <View style={styles.introCard}>
          <Text style={styles.introIcon}>۞</Text>

          <Text style={styles.introTitle}>نورٌ لقلبك</Text>

          <Text style={styles.introDescription}>
            القرآن الكريم كاملًا، متاح للقراءة دون اتصال بالإنترنت
          </Text>

          <Text style={styles.introFooter}>114 سورة • قراءة بدون إنترنت</Text>
        </View>

        <View style={styles.searchContainer}>
          <Text style={styles.searchIcon}>⌕</Text>

          <TextInput
            style={styles.searchInput}
            placeholder="ابحث عن سورة..."
            placeholderTextColor={COLORS.muted}
            value={search}
            onChangeText={setSearch}
            textAlign="right"
          />
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>سور القرآن الكريم</Text>

          <Text style={styles.surahCount}>
            {toArabicNumber(filteredSurahs.length)} سورة
          </Text>
        </View>

        {filteredSurahs.map((surah) => (
          <TouchableOpacity
            key={surah.number}
            style={styles.surahCard}
            activeOpacity={0.75}
            onPress={() => openSurah(surah)}
          >
            <View style={styles.surahNumberBox}>
              <Text style={styles.surahNumber}>
                {toArabicNumber(surah.number)}
              </Text>
            </View>

            <View style={styles.surahDetails}>
              <Text style={styles.surahName}>{surah.name}</Text>

              <Text style={styles.surahInfo}>
                {surah.revelationType === "Meccan" ? "مكية" : "مدنية"}
                {"  •  "}
                {toArabicNumber(surah.ayahs.length)} آية
              </Text>
            </View>

            <Text style={styles.surahArrow}>‹</Text>
          </TouchableOpacity>
        ))}

        {filteredSurahs.length === 0 && (
          <Text style={styles.emptyText}>لا توجد سورة بهذا الاسم</Text>
        )}

        <Text style={styles.footer}>صَدَقَ اللَّهُ الْعَظِيمُ</Text>
      </ScrollView>
    </View>
  );
}

function toArabicNumber(number: number) {
  return String(number).replace(/\d/g, (digit) => "٠١٢٣٤٥٦٧٨٩"[Number(digit)]);
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  loadingContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: "center",
    alignItems: "center",
  },

  loadingIcon: {
    color: COLORS.gold,
    fontSize: 45,
    marginBottom: 25,
  },

  loadingText: {
    color: COLORS.text,
    fontSize: 15,
    marginTop: 18,
  },

  retryButton: {
    backgroundColor: COLORS.cardLight,
    paddingHorizontal: 25,
    paddingVertical: 13,
    borderRadius: 12,
    marginTop: 22,
  },

  retryText: {
    color: COLORS.gold,
    fontSize: 14,
    fontWeight: "bold",
  },

  listContent: {
    paddingHorizontal: 20,
    paddingTop: 55,
    paddingBottom: 35,
  },

  header: {
    alignItems: "center",
    marginBottom: 25,
  },

  headerEyebrow: {
    color: COLORS.goldDark,
    fontSize: 12,
    letterSpacing: 3,
    marginBottom: 10,
  },

  pageTitle: {
    color: COLORS.text,
    fontSize: 30,
    fontWeight: "bold",
  },

  pageSubtitle: {
    color: COLORS.muted,
    fontSize: 14,
    marginTop: 8,
  },

  introCard: {
    backgroundColor: COLORS.card,
    borderRadius: 22,
    padding: 23,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 22,
  },

  introIcon: {
    color: COLORS.gold,
    fontSize: 38,
    marginBottom: 8,
  },

  introTitle: {
    color: COLORS.gold,
    fontSize: 23,
    fontWeight: "bold",
  },

  introDescription: {
    color: COLORS.text,
    fontSize: 14,
    textAlign: "center",
    marginTop: 10,
    lineHeight: 24,
  },

  introFooter: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 14,
  },

  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.card,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    marginBottom: 25,
    height: 52,
  },

  searchIcon: {
    color: COLORS.gold,
    fontSize: 27,
    marginRight: 8,
  },

  searchInput: {
    flex: 1,
    color: COLORS.text,
    fontSize: 15,
  },

  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },

  sectionTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: "bold",
  },

  surahCount: {
    color: COLORS.gold,
    fontSize: 13,
  },

  surahCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.card,
    borderRadius: 15,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  surahNumberBox: {
    width: 43,
    height: 43,
    borderRadius: 13,
    backgroundColor: COLORS.cardLight,
    alignItems: "center",
    justifyContent: "center",
  },

  surahNumber: {
    color: COLORS.gold,
    fontSize: 16,
    fontWeight: "bold",
  },

  surahDetails: {
    flex: 1,
    alignItems: "flex-end",
    marginRight: 13,
  },

  surahName: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: "bold",
  },

  surahInfo: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 5,
  },

  surahArrow: {
    color: COLORS.gold,
    fontSize: 28,
    marginLeft: 8,
  },

  emptyText: {
    color: COLORS.muted,
    textAlign: "center",
    marginTop: 35,
    fontSize: 15,
  },

  footer: {
    color: COLORS.goldDark,
    textAlign: "center",
    fontSize: 18,
    marginTop: 35,
  },

  readerHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 17,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },

  backButton: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: COLORS.card,
    alignItems: "center",
    justifyContent: "center",
  },

  backButtonText: {
    color: COLORS.gold,
    fontSize: 25,
  },

  readerHeaderTitle: {
    flex: 1,
    alignItems: "center",
  },

  readerTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: "bold",
  },

  readerSubtitle: {
    color: COLORS.gold,
    fontSize: 13,
    marginTop: 4,
  },

  headerSpacer: {
    width: 42,
  },

  fontControls: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    gap: 15,
  },

  fontLabel: {
    color: COLORS.muted,
    fontSize: 13,
  },

  fontButton: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.cardLight,
    alignItems: "center",
    justifyContent: "center",
  },

  fontButtonText: {
    color: COLORS.gold,
    fontSize: 22,
  },

  fontSizeText: {
    color: COLORS.text,
    fontSize: 14,
    minWidth: 22,
    textAlign: "center",
  },

  readerContent: {
    paddingHorizontal: 18,
    paddingBottom: 40,
  },

  surahBanner: {
    backgroundColor: COLORS.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 20,
    alignItems: "center",
    marginTop: 12,
  },

  surahBannerName: {
    color: COLORS.gold,
    fontSize: 25,
    fontWeight: "bold",
  },

  surahBannerInfo: {
    color: COLORS.muted,
    fontSize: 13,
    marginTop: 8,
  },

  bismillah: {
    color: COLORS.gold,
    fontSize: 25,
    textAlign: "center",
    marginTop: 30,
    marginBottom: 20,
    lineHeight: 48,
  },

  ayahContainer: {
    backgroundColor: COLORS.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 20,
    marginTop: 22,
  },

  ayahText: {
    color: COLORS.text,
    textAlign: "justify",
    writingDirection: "rtl",
  },

  ayahNumber: {
    color: COLORS.gold,
    fontSize: 19,
  },

  surahNavigation: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 25,
    gap: 12,
  },

  navigationButton: {
    flex: 1,
    backgroundColor: COLORS.cardLight,
    borderRadius: 13,
    padding: 15,
    alignItems: "center",
  },

  navigationText: {
    color: COLORS.gold,
    fontSize: 13,
    fontWeight: "bold",
  },

  disabledButton: {
    opacity: 0.3,
  },
});
