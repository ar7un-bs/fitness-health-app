import React, { useEffect, useRef } from 'react';
import {
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useAppContext } from '../context/AppContext';

export const WHEEL_ITEM_HEIGHT = 52;
const VISIBLE_ROWS = 5;
const SPACER_COUNT = 2;

export interface WheelOption<T extends string | number> {
  label: string;
  value: T;
}

interface WheelPickerProps<T extends string | number> {
  options: readonly WheelOption<T>[];
  value: T;
  onChange: (next: T) => void;
  width?: number;
  align?: 'center' | 'left' | 'right';
}

export function WheelPicker<T extends string | number>({
  options,
  value,
  onChange,
  width = 88,
  align = 'center',
}: WheelPickerProps<T>) {
  const { theme } = useAppContext();
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const selectedIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value)
  );

  useEffect(() => {
    const y = selectedIndex * WHEEL_ITEM_HEIGHT;
    const timer = setTimeout(() => {
      scrollRef.current?.scrollTo({ y, animated: false });
    }, 10);
    return () => clearTimeout(timer);
  }, [selectedIndex, options.length]);

  const commitOffset = (offsetY: number) => {
    const rawIndex = Math.round(offsetY / WHEEL_ITEM_HEIGHT);
    const clamped = Math.max(0, Math.min(options.length - 1, rawIndex));
    if (options[clamped] && options[clamped].value !== value) {
      onChange(options[clamped].value);
    }
  };

  const handleMomentumEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    commitOffset(e.nativeEvent.contentOffset.y);
  };

  const handleDragEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    // Only commit immediately if velocity is near zero (e.g. slow drag / web)
    const vy = e.nativeEvent.velocity?.y ?? 0;
    if (Math.abs(vy) < 0.05) {
      commitOffset(e.nativeEvent.contentOffset.y);
    }
  };

  const handleTapItem = (idx: number) => {
    scrollRef.current?.scrollTo({
      y: idx * WHEEL_ITEM_HEIGHT,
      animated: true,
    });
    if (options[idx]) {
      onChange(options[idx].value);
    }
  };

  return (
    <View style={[styles.container, { width, height: WHEEL_ITEM_HEIGHT * VISIBLE_ROWS }]}>
      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        snapToInterval={WHEEL_ITEM_HEIGHT}
        decelerationRate="fast"
        nestedScrollEnabled
        onMomentumScrollEnd={handleMomentumEnd}
        onScrollEndDrag={handleDragEnd}
        contentContainerStyle={{
          paddingVertical: WHEEL_ITEM_HEIGHT * SPACER_COUNT,
        }}
      >
        {options.map((opt, idx) => {
          const distance = Math.abs(idx - selectedIndex);
          const isSelected = distance === 0;
          const opacity =
            distance === 0 ? 1 : distance === 1 ? 0.55 : 0.24;

          return (
            <TouchableOpacity
              key={`${String(opt.value)}-${idx}`}
              activeOpacity={0.75}
              onPress={() => handleTapItem(idx)}
              style={[
                styles.itemRow,
                {
                  height: WHEEL_ITEM_HEIGHT,
                  justifyContent:
                    align === 'left'
                      ? 'flex-start'
                      : align === 'right'
                      ? 'flex-end'
                      : 'center',
                },
              ]}
            >
              <Text
                style={[
                  styles.itemText,
                  {
                    color: isSelected ? theme.onAccent : theme.textSecondary,
                    opacity,
                    fontSize: isSelected ? 22 : distance === 1 ? 18 : 15,
                    fontWeight: isSelected ? '800' : '600',
                  },
                ]}
              >
                {opt.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  itemText: {
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.3,
  },
});
