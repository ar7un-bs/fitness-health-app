import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { RootStackParamList } from '../types/navigation';
import { RADIUS, SPACING } from '../theme/colors';
import { useAppContext } from '../context/AppContext';

type Props = NativeStackScreenProps<RootStackParamList, 'Splash'>;

export function SplashScreen({ navigation }: Props) {
  const { theme } = useAppContext();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, slideAnim]);

  const handleGetStarted = () => {
    navigation.replace('Auth', { initialMode: 'register' });
  };

  const handleLogin = () => {
    navigation.replace('Auth', { initialMode: 'login' });
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      {/* Top Luminous Halo / Glowing Arc Beam */}
      <View style={styles.haloContainer}>
        <LinearGradient
          colors={['rgba(255, 234, 0, 0.45)', 'rgba(255, 234, 0, 0.1)', 'transparent']}
          style={styles.haloBeam}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
        />
      </View>

      <SafeAreaView style={styles.safeArea}>
        <View style={styles.spacer} />

        <Animated.View
          style={[
            styles.contentBlock,
            { opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
          ]}
        >
          {/* Center Minimalist Icon Symbol */}
          <View style={[styles.logoBadge, { borderColor: theme.border }]}>
            <Ionicons name="fitness" size={32} color="#FFFFFF" />
          </View>

          <Text style={[styles.title, { color: theme.textPrimary }]}>
            Welcome to <Text style={{ color: theme.accent }}>Fit</Text>Genie
          </Text>
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
            Your intelligent fitness companion that{'\n'}saves you hours weekly.
          </Text>
        </Animated.View>

        {/* Bottom Actions & Legal */}
        <Animated.View
          style={[
            styles.footer,
            { opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
          ]}
        >
          {/* Solid White Get Started Button */}
          <TouchableOpacity
            style={styles.getStartedBtn}
            activeOpacity={0.88}
            onPress={handleGetStarted}
          >
            <Text style={styles.getStartedText}>Get Started</Text>
          </TouchableOpacity>

          {/* Already have an account? Log in */}
          <TouchableOpacity
            style={styles.loginLink}
            onPress={handleLogin}
            activeOpacity={0.8}
          >
            <Text style={[styles.loginText, { color: theme.textSecondary }]}>
              Already have an account?{' '}
              <Text style={[styles.loginTextBold, { color: theme.textPrimary }]}>
                Log in
              </Text>
            </Text>
          </TouchableOpacity>

          {/* Terms and Privacy policy */}
          <Text style={[styles.legalText, { color: theme.textMuted }]}>
            By tapping Get Started, I agree with the{' '}
            <Text style={styles.legalLink}>Terms of Service</Text> and{' '}
            <Text style={styles.legalLink}>Privacy Policy</Text>.
          </Text>
        </Animated.View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  haloContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 380,
    overflow: 'hidden',
  },
  haloBeam: {
    width: '140%',
    height: 380,
    alignSelf: 'center',
    borderBottomLeftRadius: 300,
    borderBottomRightRadius: 300,
    transform: [{ scaleX: 1.4 }],
  },
  safeArea: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.xl,
  },
  spacer: {
    height: 40,
  },
  contentBlock: {
    alignItems: 'center',
    textAlign: 'center',
    marginTop: 40,
  },
  logoBadge: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.xl,
  },
  title: {
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: -0.6,
    textAlign: 'center',
    marginBottom: SPACING.sm,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
    maxWidth: 290,
  },
  footer: {
    width: '100%',
    alignItems: 'center',
    gap: SPACING.lg,
    marginBottom: SPACING.md,
  },
  getStartedBtn: {
    width: '100%',
    height: 56,
    backgroundColor: '#FFFFFF',
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 6,
  },
  getStartedText: {
    color: '#12100E',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  loginLink: {
    paddingVertical: 4,
  },
  loginText: {
    fontSize: 13,
  },
  loginTextBold: {
    fontWeight: '800',
  },
  legalText: {
    fontSize: 11,
    textAlign: 'center',
    lineHeight: 16,
    maxWidth: 310,
  },
  legalLink: {
    textDecorationLine: 'underline',
  },
});
