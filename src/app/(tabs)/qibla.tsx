
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import * as Location from 'expo-location';
import { StatusBar } from 'expo-status-bar';

const KAABA_LAT = 21.4225;
const KAABA_LON = 39.8262;

function calculateQiblaBearing(lat: number, lon: number) {
  const toRad = (value: number) => (value * Math.PI) / 180;
  const toDeg = (value: number) => (value * 180) / Math.PI;

  const lat1 = toRad(lat);
  const lat2 = toRad(KAABA_LAT);
  const deltaLon = toRad(KAABA_LON - lon);

  const y = Math.sin(deltaLon) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(deltaLon);

  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

export default function QiblaScreen() {
  const [loading, setLoading] = useState(true);
  const [qiblaBearing, setQiblaBearing] = useState<number | null>(null);
  const [heading, setHeading] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let active = true;
    let subscription: Location.LocationSubscription | null = null;

    async function startCompass() {
      try {
        setLoading(true);
        setError('');

        const permission =
          await Location.requestForegroundPermissionsAsync();

        if (permission.status !== 'granted') {
          throw new Error(
            'محتاجين إذن الموقع علشان نحدد اتجاه القبلة.'
          );
        }

        const position = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });

        if (!active) return;

        const bearing = calculateQiblaBearing(
          position.coords.latitude,
          position.coords.longitude
        );

        setQiblaBearing(bearing);

        subscription = await Location.watchHeadingAsync((result) => {
          if (!active) return;

          const currentHeading =
            result.trueHeading >= 0
              ? result.trueHeading
              : result.magHeading;

          if (Number.isFinite(currentHeading)) {
            setHeading(currentHeading);
          }
        });

        if (active) {
          setLoading(false);
        }
      } catch (err) {
        if (!active) return;

        setError(
          err instanceof Error
            ? err.message
            : 'حصل خطأ أثناء تحديد اتجاه القبلة.'
        );

        setLoading(false);
      }
    }

    startCompass();

    return () => {
      active = false;
      subscription?.remove();
    };
  }, [retryKey]);

  const relativeAngle =
    qiblaBearing !== null && heading !== null
      ? (qiblaBearing - heading + 360) % 360
      : 0;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
    >
      <StatusBar style="light" />

      <Text style={styles.eyebrow}>ATHAR • أثَر</Text>

      <Text style={styles.title}>اتجاه القبلة</Text>

      <Text style={styles.subtitle}>
        استقبل القبلة أينما كنت
      </Text>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#E8C36A" />
          <Text style={styles.message}>
            جاري تحديد اتجاه القبلة...
          </Text>
        </View>
      ) : error ? (
        <View style={styles.errorCard}>
          <Text style={styles.errorText}>{error}</Text>

          <TouchableOpacity
            style={styles.retryButton}
            onPress={() => {
              setLoading(true);
              setError('');
              setQiblaBearing(null);
              setHeading(null);
              setRetryKey(prev => prev + 1);
            }}
          >
            <Text style={styles.retryText}>حاول مرة أخرى</Text>
          </TouchableOpacity>

          <Text style={styles.hint}>
            لو المشكلة مستمرة، تأكد من تفعيل الموقع والبوصلة في جهازك.
          </Text>
        </View>
      ) : (
        <>
          <View style={styles.degreeCard}>
            <Text style={styles.degreeLabel}>
              زاوية القبلة من الشمال
            </Text>

            <Text style={styles.degree}>
              {qiblaBearing?.toFixed(1)}°
            </Text>
          </View>

          <View style={styles.compass}>
            <View style={styles.outerRing} />
            <View style={styles.innerRing} />

            <Text style={[styles.direction, styles.north]}>N</Text>
            <Text style={[styles.direction, styles.south]}>S</Text>
            <Text style={[styles.direction, styles.east]}>E</Text>
            <Text style={[styles.direction, styles.west]}>W</Text>

            <View
              style={[
                styles.needleContainer,
                {
                  transform: [
                    { rotate: `${relativeAngle}deg` },
                  ],
                },
              ]}
            >
              <View style={styles.needleTop} />

              <View style={styles.kaabaMarker}>
                <Text style={styles.kaabaIcon}>🕋</Text>
              </View>

              <View style={styles.needleBottom} />
              <View style={styles.needleCenter} />
            </View>

            <View style={styles.centerDot} />
          </View>

          <View style={styles.legend}>
            <Text style={styles.legendText}>
              🕋 علامة الكعبة — اتجاه القبلة
            </Text>
          </View>

          {heading === null ? (
            <Text style={styles.message}>
              البوصلة غير متاحة على هذا الجهاز
            </Text>
          ) : (
            <Text style={styles.instruction}>
              حرّك الموبايل حتى يشير السهم لاتجاه القبلة
            </Text>
          )}

          <View style={styles.infoCard}>
            <Text style={styles.infoTitle}>
              الكعبة المشرفة
            </Text>

            <Text style={styles.infoText}>
              مكة المكرمة • المملكة العربية السعودية
            </Text>
          </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#071D18',
  },

  content: {
    alignItems: 'center',
    paddingTop: 65,
    paddingHorizontal: 24,
    paddingBottom: 40,
  },

  eyebrow: {
    color: '#E8C36A',
    fontSize: 13,
    letterSpacing: 3,
    marginBottom: 12,
  },

  title: {
    color: '#F8F4E9',
    fontSize: 29,
    fontWeight: 'bold',
  },

  subtitle: {
    color: '#A9B9AE',
    fontSize: 14,
    marginTop: 8,
    marginBottom: 28,
  },

  center: {
    minHeight: 300,
    justifyContent: 'center',
    alignItems: 'center',
  },

  message: {
    color: '#A9B9AE',
    fontSize: 14,
    marginTop: 18,
    textAlign: 'center',
  },

  degreeCard: {
    width: '100%',
    backgroundColor: '#102B25',
    borderRadius: 18,
    padding: 18,
    alignItems: 'center',
    marginBottom: 28,
    borderWidth: 1,
    borderColor: '#294B3D',
  },

  degreeLabel: {
    color: '#A9B9AE',
    fontSize: 13,
  },

  degree: {
    color: '#E8C36A',
    fontSize: 34,
    fontWeight: 'bold',
    marginTop: 5,
  },

  compass: {
    width: 270,
    height: 270,
    borderRadius: 135,
    backgroundColor: '#102B25',
    alignItems: 'center',
    justifyContent: 'center',
  },

  outerRing: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderWidth: 2,
    borderColor: '#B99445',
    borderRadius: 135,
  },

  innerRing: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    borderWidth: 1,
    borderColor: '#294B3D',
  },

  direction: {
    position: 'absolute',
    color: '#E8C36A',
    fontWeight: 'bold',
    fontSize: 15,
  },

  north: {
    top: 13,
  },

  south: {
    bottom: 13,
  },

  east: {
    right: 17,
  },

  west: {
    left: 17,
  },

  needleContainer: {
    position: 'absolute',
    width: 54,
    height: 170,
    alignItems: 'center',
    justifyContent: 'center',
  },

  needleTop: {
    position: 'absolute',
    top: 0,
    width: 0,
    height: 0,
    borderLeftWidth: 14,
    borderRightWidth: 14,
    borderBottomWidth: 78,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: '#E8C36A',
  },

  kaabaMarker: {
    position: 'absolute',
    top: -28,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#071D18',
    borderWidth: 1.5,
    borderColor: '#E8C36A',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },

  kaabaIcon: {
    fontSize: 22,
  },

  needleBottom: {
    position: 'absolute',
    bottom: 0,
    width: 0,
    height: 0,
    borderLeftWidth: 14,
    borderRightWidth: 14,
    borderTopWidth: 78,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: '#49675A',
  },

  needleCenter: {
    position: 'absolute',
    width: 4,
    height: 145,
    backgroundColor: '#F8F4E9',
    borderRadius: 4,
  },

  centerDot: {
    width: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: '#E8C36A',
    borderWidth: 3,
    borderColor: '#071D18',
  },

  legend: {
    marginTop: 16,
    paddingHorizontal: 18,
    paddingVertical: 10,
    backgroundColor: '#102B25',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#294B3D',
  },

  legendText: {
    color: '#E8C36A',
    fontSize: 13,
    textAlign: 'center',
  },

  instruction: {
    color: '#F8F4E9',
    fontSize: 14,
    textAlign: 'center',
    marginTop: 25,
  },

  infoCard: {
    width: '100%',
    backgroundColor: '#102B25',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    marginTop: 25,
    borderWidth: 1,
    borderColor: '#294B3D',
  },

  infoTitle: {
    color: '#E8C36A',
    fontSize: 16,
    fontWeight: 'bold',
  },

  infoText: {
    color: '#A9B9AE',
    fontSize: 12,
    marginTop: 7,
  },

  errorCard: {
    backgroundColor: '#102B25',
    padding: 22,
    borderRadius: 18,
    marginTop: 60,
    width: '100%',
    alignItems: 'center',
  },

  errorText: {
    color: '#F8F4E9',
    textAlign: 'center',
    lineHeight: 25,
  },

  retryButton: {
    backgroundColor: '#E8C36A',
    paddingHorizontal: 25,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 18,
  },

  retryText: {
    color: '#071D18',
    fontWeight: 'bold',
  },

  hint: {
    color: '#A9B9AE',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 15,
    lineHeight: 20,
  },
});
