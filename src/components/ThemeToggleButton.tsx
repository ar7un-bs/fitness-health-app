import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, TouchableOpacity, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { RADIUS } from '../theme/colors';
import { useAppContext } from '../context/AppContext';

export function ThemeToggleButton({ style }: { style?: ViewStyle }) {
  const { theme, themeMode, themeAnim, toggleTheme } = useAppContext();
  const bounce = useRef(new Animated.Value(1)).current;
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    bounce.setValue(0.78);
    Animated.spring(bounce, {
      toValue: 1,
      friction: 4,
      tension: 160,
      useNativeDriver: true,
    }).start();
  }, [themeMode, bounce]);

  const rotate = themeAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg'],
  });

  return (
    <TouchableOpacity
      onPress={toggleTheme}
      activeOpacity={0.8}
      accessibilityLabel="Toggle dark or light mode"
      style={[
        styles.btn,
        {
          backgroundColor: theme.surface,
          borderColor: theme.border,
        },
        style,
      ]}
    >
      <Animated.View style={{ transform: [{ rotate }, { scale: bounce }] }}>
        <Ionicons
          name={themeMode === 'dark' ? 'sunny-outline' : 'moon-outline'}
          size={18}
          color={theme.textPrimary}
        />
      </Animated.View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  btn: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
