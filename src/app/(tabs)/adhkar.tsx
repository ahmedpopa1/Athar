
import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';

type Dhikr = {
  id: string;
  text: string;
  count: number;
  source: string;
};

type Category = {
  id: string;
  title: string;
  subtitle: string;
  adhkar: Dhikr[];
};

const STORAGE_KEY = '@athar_adhkar_progress';

const ayatKursi =
  'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَنْ ذَا الَّذِي يَشْفَعُ عِنْدَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ';

const surahIkhlas =
  'قُلْ هُوَ اللَّهُ أَحَدٌ ۝ اللَّهُ الصَّمَدُ ۝ لَمْ يَلِدْ وَلَمْ يُولَدْ ۝ وَلَمْ يَكُنْ لَهُ كُفُوًا أَحَدٌ';

const surahFalaq =
  'قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ ۝ مِنْ شَرِّ مَا خَلَقَ ۝ وَمِنْ شَرِّ غَاسِقٍ إِذَا وَقَبَ ۝ وَمِنْ شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ ۝ وَمِنْ شَرِّ حَاسِدٍ إِذَا حَسَدَ';

const surahNas =
  'قُلْ أَعُوذُ بِرَبِّ النَّاسِ ۝ مَلِكِ النَّاسِ ۝ إِلَٰهِ النَّاسِ ۝ مِنْ شَرِّ الْوَسْوَاسِ الْخَنَّاسِ ۝ الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ ۝ مِنَ الْجِنَّةِ وَالنَّاسِ';

const threeQuls = `${surahIkhlas}\n\n${surahFalaq}\n\n${surahNas}`;
const twoMuawwidhat = `${surahFalaq}\n\n${surahNas}`;

const lastTwoAyat =
  'آمَنَ الرَّسُولُ بِمَا أُنْزِلَ إِلَيْهِ مِنْ رَبِّهِ وَالْمُؤْمِنُونَ ۚ كُلٌّ آمَنَ بِاللَّهِ وَمَلَائِكَتِهِ وَكُتُبِهِ وَرُسُلِهِ لَا نُفَرِّقُ بَيْنَ أَحَدٍ مِنْ رُسُلِهِ ۚ وَقَالُوا سَمِعْنَا وَأَطَعْنَا ۖ غُفْرَانَكَ رَبَّنَا وَإِلَيْكَ الْمَصِيرُ ۝ لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا ۚ لَهَا مَا كَسَبَتْ وَعَلَيْهَا مَا اكْتَسَبَتْ ۗ رَبَّنَا لَا تُؤَاخِذْنَا إِنْ نَسِينَا أَوْ أَخْطَأْنَا ۚ رَبَّنَا وَلَا تَحْمِلْ عَلَيْنَا إِصْرًا كَمَا حَمَلْتَهُ عَلَى الَّذِينَ مِنْ قَبْلِنَا ۚ رَبَّنَا وَلَا تُحَمِّلْنَا مَا لَا طَاقَةَ لَنَا بِهِ ۖ وَاعْفُ عَنَّا وَاغْفِرْ لَنَا وَارْحَمْنَا ۚ أَنْتَ مَوْلَانَا فَانْصُرْنَا عَلَى الْقَوْمِ الْكَافِرِينَ';

const sayyidIstighfar =
  'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَٰهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي، فَاغْفِرْ لِي، فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ';

const morningMain =
  'أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، رَبِّ أَسْأَلُكَ خَيْرَ مَا فِي هَذَا الْيَوْمِ وَخَيْرَ مَا بَعْدَهُ، وَأَعُوذُ بِكَ مِنْ شَرِّ مَا فِي هَذَا الْيَوْمِ وَشَرِّ مَا بَعْدَهُ، رَبِّ أَعُوذُ بِكَ مِنَ الْكَسَلِ وَسُوءِ الْكِبَرِ، رَبِّ أَعُوذُ بِكَ مِنْ عَذَابٍ فِي النَّارِ وَعَذَابٍ فِي الْقَبْرِ';

const eveningMain =
  'أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، رَبِّ أَسْأَلُكَ خَيْرَ مَا فِي هَذِهِ اللَّيْلَةِ وَخَيْرَ مَا بَعْدَهَا، وَأَعُوذُ بِكَ مِنْ شَرِّ مَا فِي هَذِهِ اللَّيْلَةِ وَشَرِّ مَا بَعْدَهَا، رَبِّ أَعُوذُ بِكَ مِنَ الْكَسَلِ وَسُوءِ الْكِبَرِ، رَبِّ أَعُوذُ بِكَ مِنْ عَذَابٍ فِي النَّارِ وَعَذَابٍ فِي الْقَبْرِ';

const morningEveningProtection =
  'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ';

const morningTahlil =
  'لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، يُحْيِي وَيُمِيتُ، وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ';

const morningBika =
  'اللَّهُمَّ بِكَ أَصْبَحْنَا، وَبِكَ أَمْسَيْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ الْمَصِيرُ';

const eveningBika =
  'اللَّهُمَّ بِكَ أَمْسَيْنَا، وَبِكَ أَصْبَحْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ النُّشُورُ';

const categories: Category[] = [
  {
    id: 'morning',
    title: 'أذكار الصباح',
    subtitle: 'ابدأ يومك بذكر الله',
    adhkar: [
      {
        id: 'morning-quls',
        text: threeQuls,
        count: 3,
        source: 'سنن أبي داود 5082، وجامع الترمذي',
      },
      {
        id: 'morning-main',
        text: morningMain,
        count: 1,
        source: 'صحيح مسلم 2723',
      },
      {
        id: 'morning-bika',
        text: morningBika,
        count: 1,
        source: 'جامع الترمذي 3391',
      },
      {
        id: 'morning-sayyid',
        text: sayyidIstighfar,
        count: 1,
        source: 'صحيح البخاري 6306',
      },
      {
        id: 'morning-protection',
        text: morningEveningProtection,
        count: 3,
        source: 'سنن أبي داود 5088، وجامع الترمذي 3388',
      },
      {
        id: 'morning-subhan',
        text: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',
        count: 100,
        source: 'صحيح مسلم 2692',
      },
      {
        id: 'morning-tahlil',
        text: morningTahlil,
        count: 10,
        source: 'مسند أحمد 23568، وصححه الألباني',
      },
    ],
  },
  {
    id: 'evening',
    title: 'أذكار المساء',
    subtitle: 'اختم يومك بذكر الله',
    adhkar: [
      {
        id: 'evening-quls',
        text: threeQuls,
        count: 3,
        source: 'سنن أبي داود 5082، وجامع الترمذي',
      },
      {
        id: 'evening-main',
        text: eveningMain,
        count: 1,
        source: 'صحيح مسلم 2723',
      },
      {
        id: 'evening-bika',
        text: eveningBika,
        count: 1,
        source: 'جامع الترمذي 3391',
      },
      {
        id: 'evening-sayyid',
        text: sayyidIstighfar,
        count: 1,
        source: 'صحيح البخاري 6306',
      },
      {
        id: 'evening-protection',
        text: morningEveningProtection,
        count: 3,
        source: 'سنن أبي داود 5088، وجامع الترمذي 3388',
      },
      {
        id: 'evening-subhan',
        text: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',
        count: 100,
        source: 'صحيح مسلم 2692',
      },
      {
        id: 'evening-tahlil',
        text: morningTahlil,
        count: 10,
        source: 'مسند أحمد 23568، وصححه الألباني',
      },
    ],
  },
  {
    id: 'prayer',
    title: 'أذكار الصلاة',
    subtitle: 'أذكار بعد الصلاة المفروضة',
    adhkar: [
      {
        id: 'prayer-istighfar',
        text: 'أَسْتَغْفِرُ اللَّهَ',
        count: 3,
        source: 'صحيح مسلم 591',
      },
      {
        id: 'prayer-salam',
        text: 'اللَّهُمَّ أَنْتَ السَّلَامُ وَمِنْكَ السَّلَامُ، تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ',
        count: 1,
        source: 'صحيح مسلم 591',
      },
      {
        id: 'prayer-tahlil',
        text: 'لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، اللَّهُمَّ لَا مَانِعَ لِمَا أَعْطَيْتَ، وَلَا مُعْطِيَ لِمَا مَنَعْتَ، وَلَا يَنْفَعُ ذَا الْجَدِّ مِنْكَ الْجَدُّ',
        count: 1,
        source: 'صحيح البخاري 844، وصحيح مسلم 593',
      },
      {
        id: 'prayer-subhan',
        text: 'سُبْحَانَ اللَّهِ',
        count: 33,
        source: 'صحيح مسلم 597',
      },
      {
        id: 'prayer-hamd',
        text: 'الْحَمْدُ لِلَّهِ',
        count: 33,
        source: 'صحيح مسلم 597',
      },
      {
        id: 'prayer-akbar',
        text: 'اللَّهُ أَكْبَرُ',
        count: 33,
        source: 'صحيح مسلم 597',
      },
      {
        id: 'prayer-completion',
        text: 'لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ',
        count: 1,
        source: 'صحيح مسلم 597',
      },
      {
        id: 'prayer-kursi',
        text: ayatKursi,
        count: 1,
        source: 'السنن الكبرى للنسائي 9848',
      },
      {
        id: 'prayer-quls',
        text: twoMuawwidhat,
        count: 1,
        source: 'سنن أبي داود 1523، وسنن النسائي 1336',
      },
      {
        id: 'prayer-help',
        text: 'اللَّهُمَّ أَعِنِّي عَلَى ذِكْرِكَ وَشُكْرِكَ وَحُسْنِ عِبَادَتِكَ',
        count: 1,
        source: 'سنن أبي داود 1522، وسنن النسائي 1303',
      },
    ],
  },
  {
    id: 'sleep',
    title: 'أذكار النوم',
    subtitle: 'اختم يومك بذكر الله',
    adhkar: [
      {
        id: 'sleep-dua',
        text: 'بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا',
        count: 1,
        source: 'صحيح البخاري 6324',
      },
      {
        id: 'sleep-kursi',
        text: ayatKursi,
        count: 1,
        source: 'صحيح البخاري 2311',
      },
      {
        id: 'sleep-quls',
        text: threeQuls,
        count: 3,
        source: 'صحيح البخاري 5017',
      },
      {
        id: 'sleep-tasbih',
        text: 'سُبْحَانَ اللَّهِ',
        count: 33,
        source: 'صحيح البخاري 5361، وصحيح مسلم 2727',
      },
      {
        id: 'sleep-hamd',
        text: 'الْحَمْدُ لِلَّهِ',
        count: 33,
        source: 'صحيح البخاري 5361، وصحيح مسلم 2727',
      },
      {
        id: 'sleep-takbir',
        text: 'اللَّهُ أَكْبَرُ',
        count: 34,
        source: 'صحيح البخاري 5361، وصحيح مسلم 2727',
      },
      {
        id: 'sleep-last',
        text: lastTwoAyat,
        count: 1,
        source: 'صحيح البخاري 5009، وصحيح مسلم 807',
      },
    ],
  },
  {
    id: 'wake',
    title: 'أذكار الاستيقاظ',
    subtitle: 'ابدأ يومك بحمد الله',
    adhkar: [
      {
        id: 'wake-main',
        text: 'الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ',
        count: 1,
        source: 'صحيح البخاري 6324',
      },
    ],
  },
];

export default function AdhkarScreen() {
  const [selectedCategory, setSelectedCategory] = useState('morning');
  const [progress, setProgress] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadProgress = async () => {
      try {
        const saved = await AsyncStorage.getItem(STORAGE_KEY);
        if (saved) {
          setProgress(JSON.parse(saved));
        }
      } catch (error) {
        console.warn('Failed to load adhkar progress:', error);
      } finally {
        setLoading(false);
      }
    };

    loadProgress();
  }, []);

  useEffect(() => {
    if (loading) return;

    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(progress)).catch(
      (error) => console.warn('Failed to save adhkar progress:', error)
    );
  }, [progress, loading]);

  const activeCategory = useMemo(
    () => categories.find((category) => category.id === selectedCategory) ?? categories[0],
    [selectedCategory]
  );

  const completedCount = activeCategory.adhkar.filter(
    (dhikr) => (progress[dhikr.id] ?? 0) >= dhikr.count
  ).length;

  const totalCount = activeCategory.adhkar.length;
  const percentage = totalCount
    ? Math.round((completedCount / totalCount) * 100)
    : 0;

  const incrementDhikr = (dhikr: Dhikr) => {
    setProgress((current) => {
      const currentCount = current[dhikr.id] ?? 0;

      if (currentCount >= dhikr.count) {
        return current;
      }

      return {
        ...current,
        [dhikr.id]: currentCount + 1,
      };
    });
  };

  const resetCategory = () => {
    setProgress((current) => {
      const updated = { ...current };

      activeCategory.adhkar.forEach((dhikr) => {
        delete updated[dhikr.id];
      });

      return updated;
    });
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <StatusBar style="light" />
        <ActivityIndicator size="large" color="#E8C36A" />
        <Text style={styles.loadingText}>جاري تحميل الأذكار...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.header}>
          <Text style={styles.headerEyebrow}>أَذْكَارُ الْمُسْلِم</Text>
          <Text style={styles.headerTitle}>الأذكار</Text>
          <Text style={styles.headerSubtitle}>
            اطمئن قلبك بذكر الله
          </Text>
        </View>

        <View style={styles.categoryScrollWrapper}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoryList}
          >
            {categories.map((category) => {
              const selected = selectedCategory === category.id;

              return (
                <TouchableOpacity
                  key={category.id}
                  activeOpacity={0.8}
                  onPress={() => setSelectedCategory(category.id)}
                  style={[
                    styles.categoryButton,
                    selected && styles.categoryButtonActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.categoryButtonText,
                      selected && styles.categoryButtonTextActive,
                    ]}
                  >
                    {category.title}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        <View style={styles.progressCard}>
          <View style={styles.progressHeader}>
            <View>
              <Text style={styles.progressTitle}>إنجازك اليوم</Text>
              <Text style={styles.progressSubtitle}>
                {activeCategory.subtitle}
              </Text>
            </View>

            <Text style={styles.progressPercentage}>
              {percentage}%
            </Text>
          </View>

          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                { width: `${percentage}%` },
              ]}
            />
          </View>

          <View style={styles.progressFooter}>
            <Text style={styles.progressFooterText}>
              {completedCount} من {totalCount} أذكار مكتملة
            </Text>

            <TouchableOpacity onPress={resetCategory}>
              <Text style={styles.resetText}>إعادة التصفير</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>{activeCategory.title}</Text>
          <Text style={styles.sectionCount}>
            {totalCount} أذكار
          </Text>
        </View>

        {activeCategory.adhkar.map((dhikr, index) => {
          const currentCount = progress[dhikr.id] ?? 0;
          const isCompleted = currentCount >= dhikr.count;

          return (
            <View
              key={dhikr.id}
              style={[
                styles.dhikrCard,
                isCompleted && styles.dhikrCardCompleted,
              ]}
            >
              <View style={styles.dhikrTopRow}>
                <View style={styles.dhikrNumber}>
                  <Text style={styles.dhikrNumberText}>
                    {index + 1}
                  </Text>
                </View>

                {isCompleted && (
                  <Text style={styles.completedLabel}>مكتمل ✓</Text>
                )}
              </View>

              <Text style={styles.dhikrText}>
                {dhikr.text}
              </Text>

              <Text style={styles.sourceText}>
                المصدر: {dhikr.source}
              </Text>

              <View style={styles.dhikrBottomRow}>
                <View style={styles.counterInfo}>
                  <Text style={styles.counterLabel}>عدد التكرار</Text>
                  <Text style={styles.counterValue}>
                    {currentCount} / {dhikr.count}
                  </Text>
                </View>

                <TouchableOpacity
                  activeOpacity={0.8}
                  disabled={isCompleted}
                  onPress={() => incrementDhikr(dhikr)}
                  style={[
                    styles.counterButton,
                    isCompleted && styles.counterButtonCompleted,
                  ]}
                >
                  <Text style={styles.counterButtonText}>
                    {isCompleted ? 'تم' : 'تسبيح +'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        })}

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            ﴿ أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ ﴾
          </Text>
          <Text style={styles.footerSubtext}>سورة الرعد - 28</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#071D18',
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: '#071D18',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#AFC3B8',
    marginTop: 14,
    fontSize: 14,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 24,
    paddingBottom: 40,
  },
  header: {
    alignItems: 'center',
    marginBottom: 24,
  },
  headerEyebrow: {
    color: '#E8C36A',
    fontSize: 12,
    letterSpacing: 2,
    marginBottom: 8,
  },
  headerTitle: {
    color: '#F8F4E9',
    fontSize: 30,
    fontWeight: 'bold',
  },
  headerSubtitle: {
    color: '#AFC3B8',
    fontSize: 14,
    marginTop: 6,
  },
  categoryScrollWrapper: {
    marginHorizontal: -18,
    marginBottom: 20,
  },
  categoryList: {
    paddingHorizontal: 18,
    gap: 9,
  },
  categoryButton: {
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 14,
    backgroundColor: '#102B25',
    borderWidth: 1,
    borderColor: '#294B3D',
  },
  categoryButtonActive: {
    backgroundColor: '#183D32',
    borderColor: '#E8C36A',
  },
  categoryButtonText: {
    color: '#AFC3B8',
    fontSize: 13,
    fontWeight: '600',
  },
  categoryButtonTextActive: {
    color: '#E8C36A',
  },
  progressCard: {
    backgroundColor: '#102B25',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: '#294B3D',
    marginBottom: 26,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  progressTitle: {
    color: '#F8F4E9',
    fontSize: 17,
    fontWeight: 'bold',
  },
  progressSubtitle: {
    color: '#AFC3B8',
    fontSize: 12,
    marginTop: 5,
  },
  progressPercentage: {
    color: '#E8C36A',
    fontSize: 24,
    fontWeight: 'bold',
  },
  progressTrack: {
    height: 8,
    backgroundColor: '#071D18',
    borderRadius: 10,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#E8C36A',
    borderRadius: 10,
  },
  progressFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 13,
  },
  progressFooterText: {
    color: '#AFC3B8',
    fontSize: 12,
  },
  resetText: {
    color: '#E8C36A',
    fontSize: 12,
    fontWeight: '600',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  sectionTitle: {
    color: '#F8F4E9',
    fontSize: 19,
    fontWeight: 'bold',
  },
  sectionCount: {
    color: '#AFC3B8',
    fontSize: 12,
  },
  dhikrCard: {
    backgroundColor: '#102B25',
    borderRadius: 18,
    padding: 18,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#294B3D',
  },
  dhikrCardCompleted: {
    borderColor: '#E8C36A',
  },
  dhikrTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  dhikrNumber: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: '#183D32',
    justifyContent: 'center',
    alignItems: 'center',
  },
  dhikrNumberText: {
    color: '#E8C36A',
    fontSize: 13,
    fontWeight: 'bold',
  },
  completedLabel: {
    color: '#E8C36A',
    fontSize: 12,
    fontWeight: 'bold',
  },
  dhikrText: {
    color: '#F8F4E9',
    fontSize: 19,
    lineHeight: 39,
    textAlign: 'center',
    writingDirection: 'rtl',
    marginBottom: 18,
  },
  sourceText: {
    color: '#AFC3B8',
    fontSize: 11,
    textAlign: 'right',
    marginBottom: 16,
  },
  dhikrBottomRow: {
    borderTopWidth: 1,
    borderTopColor: '#294B3D',
    paddingTop: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  counterInfo: {
    gap: 4,
  },
  counterLabel: {
    color: '#AFC3B8',
    fontSize: 11,
  },
  counterValue: {
    color: '#E8C36A',
    fontSize: 17,
    fontWeight: 'bold',
  },
  counterButton: {
    backgroundColor: '#183D32',
    borderWidth: 1,
    borderColor: '#E8C36A',
    paddingHorizontal: 22,
    paddingVertical: 11,
    borderRadius: 12,
  },
  counterButtonCompleted: {
    backgroundColor: '#294B3D',
    borderColor: '#294B3D',
  },
  counterButtonText: {
    color: '#E8C36A',
    fontSize: 13,
    fontWeight: 'bold',
  },
  footer: {
    alignItems: 'center',
    marginTop: 24,
    paddingVertical: 20,
  },
  footerText: {
    color: '#E8C36A',
    fontSize: 17,
    textAlign: 'center',
    lineHeight: 32,
  },
  footerSubtext: {
    color: '#AFC3B8',
    fontSize: 12,
    marginTop: 7,
  },
});
