import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { RootStackParamList } from '../types/navigation';
import { RADIUS, SPACING } from '../theme/colors';
import { ScreenContainer } from '../components/ScreenContainer';
import { useAppContext } from '../context/AppContext';

type Props = NativeStackScreenProps<RootStackParamList, 'Auth'>;

export function AuthScreen({ navigation, route }: Props) {
  const { theme, signIn } = useAppContext();
  const [mode, setMode] = useState<'login' | 'register'>(
    route.params?.initialMode ?? 'login'
  );
  const [fullName, setFullName] = useState('Arjun Nair');
  const [email, setEmail] = useState('arjun@vitalpulse.app');
  const [password, setPassword] = useState('Pulse@2026');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = () => {
    if (!email.trim().includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.trim().length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (mode === 'register' && !fullName.trim()) {
      setError('Please enter your full name.');
      return;
    }
    setError(null);
    signIn(email, mode === 'register' ? fullName : undefined);

    if (mode === 'register') {
      navigation.replace('ProfileSetup', { isEditing: false });
    } else {
      navigation.replace('MainTabs');
    }
  };

  return (
    <ScreenContainer
      title={mode === 'login' ? 'Welcome Back' : 'Create Account'}
      subtitle="Sync daily activity, nutrition & recovery"
      showThemeToggle
      rightElement={
        <TouchableOpacity
          onPress={() => {
            signIn('demo@vitalpulse.app', 'Arjun Nair');
            navigation.replace('MainTabs');
          }}
          style={[styles.demoChip, { backgroundColor: theme.contrastBg }]}
        >
          <Text style={[styles.demoChipText, { color: theme.onContrast }]}>
            Quick Demo
          </Text>
        </TouchableOpacity>
      }
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.content}
      >
        <View
          style={[
            styles.modeSwitch,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          {(['login', 'register'] as const).map((tab) => {
            const active = mode === tab;
            return (
              <TouchableOpacity
                key={tab}
                style={[
                  styles.modeTab,
                  active && { backgroundColor: theme.accent },
                ]}
                onPress={() => {
                  setMode(tab);
                  setError(null);
                }}
                activeOpacity={0.85}
              >
                <Text
                  style={[
                    styles.modeText,
                    { color: active ? theme.onAccent : theme.textSecondary },
                  ]}
                >
                  {tab === 'login' ? 'Sign In' : 'Register'}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          {mode === 'register' ? (
            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>
                Full Name
              </Text>
              <View
                style={[
                  styles.inputWrap,
                  { backgroundColor: theme.bgElevated, borderColor: theme.border },
                ]}
              >
                <Ionicons name="person-outline" size={18} color={theme.textMuted} />
                <TextInput
                  value={fullName}
                  onChangeText={setFullName}
                  placeholder="Enter your name"
                  placeholderTextColor={theme.textMuted}
                  style={[styles.input, { color: theme.textPrimary }]}
                />
              </View>
            </View>
          ) : null}

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: theme.textSecondary }]}>
              Email Address
            </Text>
            <View
              style={[
                styles.inputWrap,
                { backgroundColor: theme.bgElevated, borderColor: theme.border },
              ]}
            >
              <Ionicons name="mail-outline" size={18} color={theme.textMuted} />
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="you@example.com"
                placeholderTextColor={theme.textMuted}
                keyboardType="email-address"
                autoCapitalize="none"
                style={[styles.input, { color: theme.textPrimary }]}
              />
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: theme.textSecondary }]}>
              Password
            </Text>
            <View
              style={[
                styles.inputWrap,
                { backgroundColor: theme.bgElevated, borderColor: theme.border },
              ]}
            >
              <Ionicons
                name="lock-closed-outline"
                size={18}
                color={theme.textMuted}
              />
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="••••••••"
                placeholderTextColor={theme.textMuted}
                secureTextEntry={!showPassword}
                style={[styles.input, { color: theme.textPrimary }]}
              />
              <TouchableOpacity onPress={() => setShowPassword((prev) => !prev)}>
                <Ionicons
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={18}
                  color={theme.textSecondary}
                />
              </TouchableOpacity>
            </View>
          </View>

          {error ? (
            <View
              style={[styles.errorBox, { backgroundColor: theme.dangerSoft }]}
            >
              <Ionicons name="alert-circle" size={16} color={theme.danger} />
              <Text style={[styles.errorText, { color: theme.danger }]}>
                {error}
              </Text>
            </View>
          ) : null}

          <TouchableOpacity
            style={[styles.submitBtn, { backgroundColor: theme.accent }]}
            onPress={handleSubmit}
            activeOpacity={0.88}
          >
            <Text style={[styles.submitText, { color: theme.onAccent }]}>
              {mode === 'login'
                ? 'Sign In to Dashboard'
                : 'Continue to Profile Setup'}
            </Text>
            <Ionicons name="arrow-forward" size={18} color={theme.onAccent} />
          </TouchableOpacity>
        </View>

        <View style={styles.dividerRow}>
          <View style={[styles.dividerLine, { backgroundColor: theme.border }]} />
          <Text style={[styles.dividerText, { color: theme.textMuted }]}>
            OR CONTINUE WITH
          </Text>
          <View style={[styles.dividerLine, { backgroundColor: theme.border }]} />
        </View>

        <View style={styles.socialRow}>
          {[
            { label: 'Google', icon: 'logo-google' as const },
            { label: 'Apple', icon: 'logo-apple' as const },
          ].map((provider) => (
            <TouchableOpacity
              key={provider.label}
              style={[
                styles.socialBtn,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}
              onPress={() => {
                signIn(email, fullName);
                navigation.replace(
                  mode === 'register' ? 'ProfileSetup' : 'MainTabs'
                );
              }}
              activeOpacity={0.8}
            >
              <Ionicons
                name={provider.icon}
                size={18}
                color={theme.textPrimary}
              />
              <Text style={[styles.socialText, { color: theme.textPrimary }]}>
                {provider.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { marginTop: SPACING.sm },
  demoChip: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
  },
  demoChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  modeSwitch: {
    flexDirection: 'row',
    borderRadius: RADIUS.pill,
    padding: 4,
    borderWidth: 1,
    marginBottom: SPACING.xl,
  },
  modeTab: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
  },
  modeText: {
    fontSize: 14,
    fontWeight: '700',
  },
  card: {
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    padding: SPACING.xl,
    gap: SPACING.lg,
  },
  fieldGroup: { gap: 8 },
  label: {
    fontSize: 12,
    fontWeight: '600',
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    height: 50,
  },
  input: {
    flex: 1,
    fontSize: 15,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: SPACING.md,
    borderRadius: RADIUS.sm,
  },
  errorText: {
    fontSize: 13,
    flex: 1,
  },
  submitBtn: {
    borderRadius: RADIUS.pill,
    paddingVertical: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: SPACING.xs,
  },
  submitText: {
    fontSize: 15,
    fontWeight: '800',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    marginVertical: SPACING.xl,
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  dividerText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  socialRow: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  socialBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 50,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
  socialText: {
    fontSize: 14,
    fontWeight: '700',
  },
});
