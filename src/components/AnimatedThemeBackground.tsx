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
  const { themeAnim } = useAppContext();

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={[
          LIGHT_THEME.bgGradientTop,
          LIGHT_THEME.bg,
          LIGHT_THEME.bgGradientBottom,
        ]}
        style={StyleSheet.absoluteFill}
      />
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
