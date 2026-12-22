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
      </Animated.View>

      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
