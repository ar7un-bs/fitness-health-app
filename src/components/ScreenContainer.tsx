import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { RADIUS, SPACING } from '../theme/colors';
import { useAppContext } from '../context/AppContext';

interface ScreenContainerProps {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
  onBack?: () => void;
  rightElement?: React.ReactNode;
  showThemeToggle?: boolean;
  hasFloatingDock?: boolean;
  scrollable?: boolean;
  contentStyle?: ViewStyle;
}

export function ScreenContainer({
  children,
  title,
  subtitle,
  onBack,
  rightElement,
  showThemeToggle = false,
  hasFloatingDock = false,
  scrollable = true,
  contentStyle,
}: ScreenContainerProps) {
  const { theme, themeMode, toggleTheme } = useAppContext();

  const header =
    title || onBack || rightElement || showThemeToggle ? (
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          {onBack ? (
            <TouchableOpacity
              onPress={onBack}
              style={[
                styles.circleBtn,
                { backgroundColor: theme.contrastBg },
              ]}
              activeOpacity={0.8}
              accessibilityLabel="Go back"
            >
              <Ionicons name="chevron-back" size={20} color={theme.onContrast} />
            </TouchableOpacity>
          ) : null}
          <View style={styles.titleBlock}>
            {title ? (
              <Text style={[styles.title, { color: theme.textPrimary }]}>
                {title}
              </Text>
            ) : null}
            {subtitle ? (
              <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
                {subtitle}
              </Text>
            ) : null}
          </View>
        </View>

        <View style={styles.headerRight}>
          {showThemeToggle ? (
            <TouchableOpacity
              onPress={toggleTheme}
              style={[
                styles.circleBtn,
                {
                  backgroundColor: theme.surface,
                  borderWidth: 1,
                  borderColor: theme.border,
                },
              ]}
              activeOpacity={0.8}
              accessibilityLabel="Toggle dark or light mode"
            >
              <Ionicons
                name={themeMode === 'dark' ? 'sunny-outline' : 'moon-outline'}
                size={18}
                color={theme.textPrimary}
              />
            </TouchableOpacity>
          ) : null}
          {rightElement}
        </View>
      </View>
    ) : null;

  return (
    <LinearGradient
      colors={[theme.bgGradientTop, theme.bg, theme.bgGradientBottom]}
      style={styles.gradient}
    >
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        {header}
        {scrollable ? (
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={[
              styles.scrollContent,
              { paddingBottom: hasFloatingDock ? 108 : 36 },
              contentStyle,
            ]}
            showsVerticalScrollIndicator={false}
          >
            {children}
          </ScrollView>
        ) : (
          <View
            style={[
              styles.flexContent,
              { paddingBottom: hasFloatingDock ? 96 : 16 },
              contentStyle,
            ]}
          >
            {children}
          </View>
        )}
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: { flex: 1 },
  safeArea: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.md,
    gap: SPACING.md,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    flex: 1,
  },
  titleBlock: {
    flex: 1,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  circleBtn: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  scroll: { flex: 1 },
  scrollContent: {
    paddingHorizontal: SPACING.lg,
  },
  flexContent: {
    flex: 1,
    paddingHorizontal: SPACING.lg,
  },
});
