import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { RADIUS, SPACING } from '../theme/colors';
import { useAppContext } from '../context/AppContext';

interface SegmentedControlProps<T extends string> {
  options: readonly T[];
  value: T;
  onChange: (next: T) => void;
  variant?: 'accent' | 'contrast';
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  variant = 'accent',
}: SegmentedControlProps<T>) {
  const { theme } = useAppContext();

  const activeBg = variant === 'accent' ? theme.accent : theme.contrastBg;
  const activeText = variant === 'accent' ? theme.onAccent : theme.onContrast;

  return (
    <View
      style={[
        styles.track,
        { backgroundColor: theme.surface, borderColor: theme.border },
      ]}
    >
      {options.map((option) => {
        const active = option === value;
        return (
          <TouchableOpacity
            key={option}
            style={[
              styles.thumb,
              active && [
                styles.thumbActive,
                { backgroundColor: activeBg },
              ],
            ]}
            onPress={() => onChange(option)}
            activeOpacity={0.82}
          >
            <Text
              numberOfLines={1}
              style={[
                styles.label,
                { color: active ? activeText : theme.textSecondary },
                active && styles.labelActive,
              ]}
            >
              {option}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    padding: 4,
    gap: 4,
  },
  thumb: {
    flex: 1,
    paddingVertical: 9,
    paddingHorizontal: SPACING.sm,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbActive: {
    shadowColor: '#000',
    shadowOpacity: 0.14,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
  },
  labelActive: {
    fontWeight: '800',
  },
});
