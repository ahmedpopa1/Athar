
import React, { useEffect, useRef, useState } from 'react';

import {
  View,
  Text,
  StyleSheet,
  Switch,
  ScrollView,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';

import {
  AdhanSettings,
  defaultSettings,
  getAdhanSettings,
  saveAdhanSettings,
} from '../services/adhanSettings';

import { getCurrentLocation } from '../services/prayerService';

import {
  scheduleNextSevenDaysAdhanNotifications,
} from '../services/notificationService';

const prayerList = [
  { key: 'Fajr', name: 'الفجر', icon: '☀' },
  { key: 'Dhuhr', name: 'الظهر', icon: '☀' },
  { key: 'Asr', name: 'العصر', icon: '🌤' },
  { key: 'Maghrib', name: 'المغرب', icon: '🌅' },
  { key: 'Isha', name: 'العشاء', icon: '☾' },
] as const;

const prayerArabicNames: Record<keyof AdhanSettings, string> = {
  Fajr: 'الفجر',
  Dhuhr: 'الظهر',
  Asr: 'العصر',
  Maghrib: 'المغرب',
  Isha: 'العشاء',
};

export default function SettingsScreen() {
  const [settings, setSettings] =
    useState<AdhanSettings>(defaultSettings);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [message, setMessage] = useState('');
  const [locationName, setLocationName] =
    useState('جاري تحديد الموقع...');

  const settingsRef = useRef<AdhanSettings>(defaultSettings);
  const changeIdRef = useRef(0);

  // ترتيب عمليات الحفظ والجدولة لمنع تعارضها.
  const workQueueRef = useRef<Promise<void>>(Promise.resolve());

  function queueSettingsUpdate(changeId: number) {
    workQueueRef.current = workQueueRef.current
      .then(async () => {
        const latestSettings = settingsRef.current;

        await saveAdhanSettings(latestSettings);

        // تجاهل أي عملية قديمة لو المستخدم غيّر الإعدادات بعدها.
        if (changeId !== changeIdRef.current) return;

        setMessage(
          'تم حفظ الإعدادات، جاري تحديث مواعيد الإشعارات...'
        );

        const count =
          await scheduleNextSevenDaysAdhanNotifications(
            latestSettings
          );

        if (changeId === changeIdRef.current) {
          setMessage(
            `تم تحديث الإعدادات بنجاح. الإشعارات المجدولة: ${count}`
          );
        }
      })
      .catch((error) => {
        console.log('ATHAR settings update error:', error);

        if (changeId === changeIdRef.current) {
          setMessage(
            'حصل خطأ أثناء حفظ الإعدادات أو تحديث الإشعارات'
          );
        }
      });
  }

  useEffect(() => {
    let mounted = true;

    async function loadSettings() {
      try {
        const saved = await getAdhanSettings();

        if (!mounted) return;

        settingsRef.current = saved;
        setSettings(saved);
        setLoading(false);

        const initialChangeId = changeIdRef.current;

        workQueueRef.current = workQueueRef.current
          .then(async () => {
            const latestSettings = settingsRef.current;

            const location = await getCurrentLocation();

            if (!mounted) return;

            setLocationName(`${location.city}، مصر`);

            const count =
              await scheduleNextSevenDaysAdhanNotifications(
                latestSettings,
                location
              );

            if (
              mounted &&
              initialChangeId === changeIdRef.current
            ) {
              setMessage(
                `تم جدولة ${count} إشعار خلال 7 أيام`
              );
            }
          })
          .catch((error) => {
            console.log(
              'ATHAR initial scheduling error:',
              error
            );

            if (mounted) {
              setMessage('تعذر تحديث جدول الإشعارات');
            }
          });
      } catch (error) {
        console.log('ATHAR settings loading error:', error);

        if (mounted) {
          setMessage('تعذر تحميل الإعدادات');
          setLoading(false);
        }
      }
    }

    loadSettings();

    return () => {
      mounted = false;
    };
  }, []);

  async function refreshLocation() {
    if (refreshing || loading) return;

    try {
      setRefreshing(true);
      setMessage('جاري تحديث موقعك والمواقيت...');

      // جلب الموقع مرة واحدة فقط.
      const location = await getCurrentLocation();

      setLocationName(`${location.city}، مصر`);

      const currentChangeId = changeIdRef.current;

      // إضافة عملية تحديث الموقع إلى طابور العمليات.
      const refreshTask = workQueueRef.current
        .then(async () => {
          const latestSettings = settingsRef.current;

          const count =
            await scheduleNextSevenDaysAdhanNotifications(
              latestSettings,
              location
            );

          if (currentChangeId === changeIdRef.current) {
            setMessage(
              `تم تحديث الموقع وجدولة ${count} إشعار`
            );
          }
        })
        .catch((error) => {
          console.log(
            'ATHAR location scheduling error:',
            error
          );

          if (currentChangeId === changeIdRef.current) {
            setMessage('تعذر تحديث جدول الإشعارات');
          }
        });

      workQueueRef.current = refreshTask;

      // انتظار انتهاء الجدولة قبل إيقاف مؤشر التحميل.
      await refreshTask;
    } catch (error) {
      console.log('ATHAR location refresh error:', error);
      setMessage('تعذر تحديث الموقع');
    } finally {
      setRefreshing(false);
    }
  }

  function togglePrayer(
    key: keyof AdhanSettings,
    value: boolean
  ) {
    const updated: AdhanSettings = {
      ...settingsRef.current,
      [key]: value,
    };

    settingsRef.current = updated;
    setSettings(updated);

    const changeId = ++changeIdRef.current;

    const action = value ? 'تفعيل' : 'إيقاف';

    setMessage(
      `تم ${action} إشعار صلاة ${prayerArabicNames[key]}، جاري تحديث الجدولة...`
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
          موقعك الحالي
        </Text>

        <Text style={styles.locationName}>
          {locationName}
        </Text>

        <TouchableOpacity
          style={[
            styles.refreshButton,
            (refreshing || loading) && styles.disabledButton,
          ]}
          onPress={refreshLocation}
          disabled={refreshing || loading}
        >
          <Text style={styles.refreshButtonText}>
            {refreshing
              ? 'جاري التحديث...'
              : '↻ تحديث الموقع والمواقيت'}
          </Text>
        </TouchableOpacity>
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
                  false: '#405047',
                  true: '#B99445',
                }}
                thumbColor="#FFFFFF"
              />
            </View>
          ))}

          {!!message && (
            <View style={styles.messageCard}>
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
    backgroundColor: '#071D18',
  },
  content: {
    padding: 20,
    paddingTop: 55,
    paddingBottom: 40,
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  moon: {
    color: '#E8C36A',
    fontSize: 42,
    marginBottom: 8,
  },
  title: {
    color: '#F2D58A',
    fontSize: 29,
    fontWeight: 'bold',
  },
  subtitle: {
    color: '#A7B6AD',
    fontSize: 14,
    marginTop: 8,
  },
  sectionTitle: {
    color: '#F2D58A',
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'right',
    marginBottom: 13,
    marginTop: 10,
  },
  sectionDescription: {
    color: '#A7B6AD',
    textAlign: 'right',
    fontSize: 13,
    marginBottom: 14,
  },
  locationCard: {
    backgroundColor: '#102B25',
    borderWidth: 1,
    borderColor: '#294B3D',
    padding: 20,
    borderRadius: 20,
    marginBottom: 25,
    alignItems: 'center',
  },
  locationIcon: {
    color: '#E8C36A',
    fontSize: 28,
  },
  locationLabel: {
    color: '#A7B6AD',
    fontSize: 13,
    marginTop: 8,
  },
  locationName: {
    color: '#F2D58A',
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 8,
  },
  refreshButton: {
    backgroundColor: '#294B3D',
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 18,
    width: '100%',
  },
  refreshButtonText: {
    color: '#F2D58A',
    fontWeight: 'bold',
  },
  prayerCard: {
    backgroundColor: '#102B25',
    borderWidth: 1,
    borderColor: '#294B3D',
    padding: 18,
    borderRadius: 16,
    marginBottom: 11,
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  prayerInfo: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 12,
  },
  prayerIcon: {
    fontSize: 22,
  },
  prayerName: {
    color: '#F1F1E8',
    fontSize: 17,
    fontWeight: '600',
  },
  disabledButton: {
    opacity: 0.6,
  },
  loader: {
    marginVertical: 35,
  },
  messageCard: {
    backgroundColor: '#102B25',
    padding: 15,
    borderRadius: 12,
    marginTop: 17,
    borderWidth: 1,
    borderColor: '#294B3D',
  },
  message: {
    color: '#E8C36A',
    fontSize: 14,
    textAlign: 'center',
  },
  footer: {
    alignItems: 'center',
    marginTop: 38,
  },
  footerName: {
    color: '#D6B45F',
    fontSize: 17,
    fontWeight: 'bold',
    letterSpacing: 3,
  },
  footerVersion: {
    color: '#71877B',
    fontSize: 11,
    marginTop: 7,
  },
});
