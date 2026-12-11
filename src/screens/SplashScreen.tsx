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
import { COLORS, RADIUS, SPACING } from '../theme/colors';
import { RingProgress } from '../components/RingProgress';

type Props = NativeStackScreenProps<RootStackParamList, 'Splash'>;

export function SplashScreen({ navigation }: Props) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 650,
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
      colors={['#07090D', '#0D141E', '#0A0D12']}
      style={styles.container}
    >
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.topTagRow}>
          <View style={styles.pill}>
            <View style={styles.dot} />
            <Text style={styles.pillText}>SMART WELLNESS OS</Text>
          </View>
        </View>

        <Animated.View
          style={[
            styles.centerBlock,
            { opacity: fadeAnim, transform: [{ scale: scaleAnim }] },
          ]}
        >
          <View style={styles.ringGlow}>
            <RingProgress
              size={146}
              strokeWidth={10}
              progress={0.82}
              color={COLORS.lime}
              trackColor={COLORS.surfaceAlt}
            >
              <View style={styles.logoInner}>
                <Ionicons name="pulse" size={44} color={COLORS.lime} />
              </View>
            </RingProgress>
          </View>

          <Text style={styles.brand}>
            Vital<Text style={styles.brandAccent}>Pulse</Text>
          </Text>
          <Text style={styles.tagline}>
            Track every step, meal, heartbeat, and posture check in one unified
            performance hub.
          </Text>

          <View style={styles.featurePills}>
            {['Biometrics', 'AI Food Scan', 'Posture Coach'].map((label) => (
              <View key={label} style={styles.featureChip}>
                <Ionicons name="checkmark-circle" size={14} color={COLORS.emerald} />
                <Text style={styles.featureText}>{label}</Text>
              </View>
            ))}
          </View>
        </Animated.View>

        <View style={styles.footer}>
          <TouchableOpacity
            style={styles.primaryBtn}
            activeOpacity={0.86}
            onPress={() => navigation.replace('Auth', { initialMode: 'register' })}
          >
            <Text style={styles.primaryBtnText}>Get Started</Text>
            <Ionicons name="arrow-forward" size={18} color={COLORS.bg} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryBtn}
            activeOpacity={0.8}
            onPress={() => navigation.replace('Auth', { initialMode: 'login' })}
          >
            <Text style={styles.secondaryBtnText}>
              Already have an account?{' '}
              <Text style={styles.secondaryAccent}>Sign In</Text>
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
  topTagRow: {
    alignItems: 'center',
    marginTop: SPACING.sm,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.lime,
  },
  pillText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.1,
    color: COLORS.textSecondary,
  },
  centerBlock: {
    alignItems: 'center',
  },
  ringGlow: {
    padding: 14,
    borderRadius: 999,
    backgroundColor: 'rgba(184, 255, 60, 0.06)',
    marginBottom: SPACING.xl,
  },
  logoInner: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  brand: {
    fontSize: 38,
    fontWeight: '800',
    color: COLORS.textPrimary,
    letterSpacing: -1,
  },
  brandAccent: {
    color: COLORS.lime,
  },
  tagline: {
    fontSize: 15,
    lineHeight: 22,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: SPACING.md,
    maxWidth: 310,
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
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
  },
  featureText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  footer: {
    gap: SPACING.md,
  },
  primaryBtn: {
    backgroundColor: COLORS.lime,
    borderRadius: RADIUS.pill,
    paddingVertical: 16,
    paddingHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnText: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.bg,
  },
  secondaryBtn: {
    paddingVertical: 10,
    alignItems: 'center',
  },
  secondaryBtnText: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  secondaryAccent: {
    color: COLORS.lime,
    fontWeight: '700',
  },
});
