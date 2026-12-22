import React from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { DARK_THEME, LIGHT_THEME } from '../theme/colors';
import { useAppContext } from '../context/AppContext';

export function AnimatedThemeBackground({
  children,
}: {
  children: React.ReactNode;
}) {
  const { theme, themeAnim } = useAppContext();

  const lightOpacity = themeAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0],
  });

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { opacity: lightOpacity }]}
      >
        <LinearGradient
          colors={[
            LIGHT_THEME.bgGradientTop,
            LIGHT_THEME.bg,
            LIGHT_THEME.bgGradientBottom,
          ]}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>

      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { opacity: themeAnim }]}
      >
        <LinearGradient
          colors={[
            DARK_THEME.bgGradientTop,
            DARK_THEME.bg,
            DARK_THEME.bgGradientBottom,
          ]}
          style={StyleSheet.absoluteFill}
        />
        {/* Electric Yellow Atmospheric Glow Orbs */}
        <View style={styles.topGlowOrb} />
        <View style={styles.centerGlowOrb} />
      </Animated.View>

      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  topGlowOrb: {
    position: 'absolute',
    top: -100,
    right: -80,
    width: 320,
    height: 320,
    borderRadius: 160,
    backgroundColor: 'rgba(255, 234, 0, 0.12)',
  },
  centerGlowOrb: {
    position: 'absolute',
    top: '35%',
    left: -100,
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: 'rgba(250, 204, 21, 0.09)',
  },
});
