
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import Animated, {
  Easing,
  Keyframe,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

const DURATION = 1400;

const splashKeyframe = new Keyframe({
  0: {
    opacity: 1,
    transform: [{ scale: 0.88 }],
  },
  35: {
    opacity: 1,
    transform: [{ scale: 1.04 }],
    easing: Easing.out(Easing.cubic),
  },
  75: {
    opacity: 1,
    transform: [{ scale: 1 }],
  },
  100: {
    opacity: 0,
    transform: [{ scale: 1.04 }],
    easing: Easing.inOut(Easing.ease),
  },
});

const logoKeyframe = new Keyframe({
  0: {
    opacity: 0,
    transform: [{ translateY: 18 }],
  },
  100: {
    opacity: 1,
    transform: [{ translateY: 0 }],
    easing: Easing.out(Easing.cubic),
  },
});

const moonKeyframe = new Keyframe({
  0: {
    opacity: 0,
    transform: [{ scale: 0.5 }, { rotate: '-25deg' }],
  },
  100: {
    opacity: 1,
    transform: [{ scale: 1 }, { rotate: '0deg' }],
    easing: Easing.out(Easing.back(1.5)),
  },
});

export function AnimatedSplashOverlay() {
  const [animate, setAnimate] = useState(false);
  const [visible, setVisible] = useState(true);

  if (!visible) return null;

  const logo = (
    <View style={styles.logoContainer}>
      <Animated.View
        entering={moonKeyframe.duration(900)}
        style={styles.moonContainer}
      >
        <Text style={styles.moon}>☾</Text>
      </Animated.View>

      <Animated.Text
        entering={logoKeyframe.delay(250).duration(800)}
        style={styles.arabicName}
      >
        أثَر
      </Animated.Text>

      <Animated.Text
        entering={logoKeyframe.delay(450).duration(800)}
        style={styles.englishName}
      >
        A T H A R
      </Animated.Text>

      <View style={styles.goldLine} />

      <Animated.Text
        entering={logoKeyframe.delay(650).duration(800)}
        style={styles.tagline}
      >
        خطوة نحو طمأنينة أكبر
      </Animated.Text>
    </View>
  );

  if (!animate) {
    return (
      <View
        onLayout={() => {
          SplashScreen.hideAsync().finally(() => {
            setAnimate(true);
          });
        }}
        style={styles.splashOverlay}
      >
        {logo}
      </View>
    );
  }

  return (
    <Animated.View
      entering={splashKeyframe.duration(DURATION).withCallback(
        (finished) => {
          'worklet';

          if (finished) {
            scheduleOnRN(setVisible, false);
          }
        }
      )}
      style={styles.splashOverlay}
    >
      {logo}
    </Animated.View>
  );
}

export function AnimatedIcon() {
  return (
    <View style={styles.iconContainer}>
      <View style={styles.iconBorder}>
        <Text style={styles.iconMoon}>☾</Text>
        <Text style={styles.iconArabic}>أثَر</Text>
        <Text style={styles.iconEnglish}>ATHAR</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  splashOverlay: {
  ...StyleSheet.absoluteFill,
    backgroundColor: '#071D18',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },

  logoContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },

  moonContainer: {
    width: 100,
    height: 100,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },

  moon: {
    color: '#E8C36A',
    fontSize: 88,
    lineHeight: 100,
  },

  arabicName: {
    color: '#F2D58A',
    fontSize: 58,
    fontWeight: 'bold',
    textAlign: 'center',
    marginTop: 8,
  },

  englishName: {
    color: '#D6B45F',
    fontSize: 19,
    fontWeight: '600',
    letterSpacing: 5,
    marginTop: 5,
  },

  goldLine: {
    width: 90,
    height: 2,
    backgroundColor: '#B99445',
    marginVertical: 22,
    borderRadius: 5,
  },

  tagline: {
    color: '#E7E0CD',
    fontSize: 15,
    textAlign: 'center',
  },

  iconContainer: {
    width: 128,
    height: 128,
    alignItems: 'center',
    justifyContent: 'center',
  },

  iconBorder: {
    width: 120,
    height: 120,
    borderRadius: 32,
    borderWidth: 2,
    borderColor: '#D6B45F',
    backgroundColor: '#102B25',
    alignItems: 'center',
    justifyContent: 'center',
  },

  iconMoon: {
    color: '#F2D58A',
    fontSize: 38,
  },

  iconArabic: {
    color: '#F2D58A',
    fontSize: 27,
    fontWeight: 'bold',
  },

  iconEnglish: {
    color: '#D6B45F',
    fontSize: 10,
    letterSpacing: 3,
    marginTop: 4,
  },
});
