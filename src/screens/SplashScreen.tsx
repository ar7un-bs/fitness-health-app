import React, { useEffect, useRef } from 'react';
import {
  Animated,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { RootStackParamList } from '../types/navigation';
import { RADIUS, SPACING } from '../theme/colors';
import { RingProgress } from '../components/RingProgress';
import { useAppContext } from '../context/AppContext';

type Props = NativeStackScreenProps<RootStackParamList, 'Splash'>;

export function SplashScreen({ navigation }: Props) {
  const { theme, themeMode, toggleTheme } = useAppContext();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.92)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 7,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, scaleAnim]);

  return (
    <LinearGradient
      colors={[theme.bgGradientTop, theme.bg, theme.bgGradientBottom]}
      style={styles.container}
    >
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.topRow}>
          <View
            style={[
              styles.pill,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <View style={[styles.dot, { backgroundColor: theme.accent }]} />
            <Text style={[styles.pillText, { color: theme.textSecondary }]}>
              VITALPULSE OS
            </Text>
          </View>

          <TouchableOpacity
            onPress={toggleTheme}
            style={[
              styles.themeBtn,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
            accessibilityLabel="Toggle theme"
          >
            <Ionicons
              name={themeMode === 'dark' ? 'sunny-outline' : 'moon-outline'}
              size={18}
              color={theme.textPrimary}
            />
          </TouchableOpacity>
        </View>

        <Animated.View
          style={[
            styles.centerBlock,
            { opacity: fadeAnim, transform: [{ scale: scaleAnim }] },
          ]}
        >
          <View
            style={[styles.ringGlow, { backgroundColor: theme.accentSoft }]}
          >
            <RingProgress
              size={140}
              strokeWidth={10}
              progress={0.82}
              color={theme.accent}
              trackColor={theme.surfaceAlt}
            >
              <View
                style={[
                  styles.logoInner,
                  {
                    backgroundColor: theme.surface,
                    borderColor: theme.border,
                  },
                ]}
              >
                <Ionicons name="pulse" size={42} color={theme.accent} />
              </View>
            </RingProgress>
          </View>

          <Text style={[styles.brand, { color: theme.textPrimary }]}>
            Vital<Text style={{ color: theme.accent }}>Pulse</Text>
          </Text>
          <Text style={[styles.tagline, { color: theme.textSecondary }]}>
            Precision daily tracking for biometrics, nutrition, recovery, and
            posture alignment.
          </Text>

          <View style={styles.featurePills}>
            {['Biometrics', 'Food Scan', 'Posture Check'].map((label) => (
              <View
                key={label}
                style={[
                  styles.featureChip,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}
              >
                <Ionicons
                  name="checkmark-circle"
                  size={14}
                  color={theme.accent}
                />
                <Text
                  style={[styles.featureText, { color: theme.textPrimary }]}
                >
                  {label}
                </Text>
              </View>
            ))}
          </View>
        </Animated.View>

        <View style={styles.footer}>
          <TouchableOpacity
            style={[styles.primaryBtn, { backgroundColor: theme.accent }]}
            activeOpacity={0.86}
            onPress={() =>
              navigation.replace('Auth', { initialMode: 'register' })
            }
          >
            <Text style={[styles.primaryBtnText, { color: theme.onAccent }]}>
              Get Started
            </Text>
            <Ionicons name="arrow-forward" size={18} color={theme.onAccent} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.secondaryBtn,
              { backgroundColor: theme.contrastBg },
            ]}
            activeOpacity={0.84}
            onPress={() => navigation.replace('Auth', { initialMode: 'login' })}
          >
            <Text style={[styles.secondaryBtnText, { color: theme.onContrast }]}>
              Sign In
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: {
    flex: 1,
    paddingHorizontal: SPACING.xl,
    justifyContent: 'space-between',
    paddingVertical: SPACING.xl,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: SPACING.xs,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  pillText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.1,
  },
  themeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerBlock: {
    alignItems: 'center',
  },
  ringGlow: {
    padding: 14,
    borderRadius: 999,
    marginBottom: SPACING.xl,
  },
  logoInner: {
    width: 92,
    height: 92,
    borderRadius: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  brand: {
    fontSize: 38,
    fontWeight: '800',
    letterSpacing: -1,
  },
  tagline: {
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
    marginTop: SPACING.md,
    maxWidth: 300,
  },
  featurePills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: SPACING.sm,
    marginTop: SPACING.xl,
  },
  featureChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
  },
  featureText: {
    fontSize: 12,
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  primaryBtn: {
    flex: 1.35,
    borderRadius: RADIUS.pill,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnText: {
    fontSize: 15,
    fontWeight: '800',
  },
  secondaryBtn: {
    flex: 1,
    borderRadius: RADIUS.pill,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    fontSize: 15,
    fontWeight: '700',
  },
});
