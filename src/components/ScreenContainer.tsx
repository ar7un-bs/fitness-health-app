import React, { useCallback, useRef } from 'react';
import {
  Animated,
  Easing,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { RADIUS, SPACING } from '../theme/colors';
import { useAppContext } from '../context/AppContext';
import { AnimatedThemeBackground } from './AnimatedThemeBackground';
import { ThemeToggleButton } from './ThemeToggleButton';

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
  const { theme } = useAppContext();
  const insets = useSafeAreaInsets();
  const dockClearance = Math.max(insets.bottom, 12) + 94;
  const contentFade = useRef(new Animated.Value(0.45)).current;
  const contentShift = useRef(new Animated.Value(8)).current;

  useFocusEffect(
    useCallback(() => {
      contentFade.setValue(0.45);
      contentShift.setValue(8);
      Animated.parallel([
        Animated.timing(contentFade, {
          toValue: 1,
          duration: 210,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(contentShift, {
          toValue: 0,
          duration: 210,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start();
    }, [contentFade, contentShift])
  );

  const header =
    title || onBack || rightElement || showThemeToggle ? (
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          {onBack ? (
            <TouchableOpacity
              onPress={onBack}
              style={[
                styles.circleBtn,
                {
                  backgroundColor: theme.surface,
                  borderWidth: 1,
                  borderColor: theme.border,
                },
              ]}
              activeOpacity={0.8}
              accessibilityLabel="Go back"
            >
              <Ionicons
                name="chevron-back"
                size={19}
                color={theme.textPrimary}
              />
            </TouchableOpacity>
          ) : null}
          <View style={styles.titleBlock}>
            {title ? (
              <Text
                style={[styles.title, { color: theme.textPrimary }]}
                numberOfLines={1}
              >
                {title}
              </Text>
            ) : null}
            {subtitle ? (
              <Text
                style={[styles.subtitle, { color: theme.textSecondary }]}
                numberOfLines={1}
              >
                {subtitle}
              </Text>
            ) : null}
          </View>
        </View>

        <View style={styles.headerRight}>
          {showThemeToggle ? <ThemeToggleButton style={styles.circleBtn} /> : null}
          {rightElement}
        </View>
      </View>
    ) : null;

  return (
    <AnimatedThemeBackground>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <Animated.View
          style={[
            styles.safeArea,
            {
              opacity: contentFade,
              transform: [{ translateY: contentShift }],
            },
          ]}
        >
          {header}
          {scrollable ? (
            <ScrollView
              style={styles.scroll}
              contentContainerStyle={[
                styles.scrollContent,
                { paddingBottom: hasFloatingDock ? dockClearance : 32 },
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
                { paddingBottom: hasFloatingDock ? dockClearance : 16 },
                contentStyle,
              ]}
            >
              {children}
            </View>
          )}
        </Animated.View>

        {hasFloatingDock ? (
          <LinearGradient
            colors={['transparent', theme.bg]}
            style={[
              styles.bottomFade,
              { height: Math.max(insets.bottom, 12) + 84 },
            ]}
            pointerEvents="none"
          />
        ) : null}
      </SafeAreaView>
    </AnimatedThemeBackground>
  );
}

const styles = StyleSheet.create({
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
  titleBlock: { flex: 1 },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  circleBtn: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 21,
    fontWeight: '800',
    letterSpacing: -0.5,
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
  bottomFade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
});
