import React, { useEffect, useRef } from 'react';
import {
  Animated,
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

  const scrollY = useRef(
    new Animated.Value(selectedIndex * WHEEL_ITEM_HEIGHT)
  ).current;

  // Prevent useEffect from fighting user scroll or tap-to-scroll animations
  const internalUpdateRef = useRef<T | null>(null);
  const momentumRunningRef = useRef(false);
  const snapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (internalUpdateRef.current === value) {
      internalUpdateRef.current = null;
      return;
    }
    const targetY = selectedIndex * WHEEL_ITEM_HEIGHT;
    scrollY.setValue(targetY);
    const frame = requestAnimationFrame(() => {
      scrollRef.current?.scrollTo({ y: targetY, animated: false });
    });
    return () => cancelAnimationFrame(frame);
  }, [selectedIndex, options.length, value, scrollY]);

  useEffect(() => {
    return () => {
      if (snapTimerRef.current) clearTimeout(snapTimerRef.current);
    };
  }, []);

  const commitOffset = (offsetY: number) => {
    const rawIndex = Math.round(offsetY / WHEEL_ITEM_HEIGHT);
    const clamped = Math.max(0, Math.min(options.length - 1, rawIndex));
    const chosen = options[clamped];
    if (chosen && chosen.value !== value) {
      internalUpdateRef.current = chosen.value;
      onChange(chosen.value);
    }
  };

  const handleScrollBeginDrag = () => {
    momentumRunningRef.current = false;
    if (snapTimerRef.current) clearTimeout(snapTimerRef.current);
  };

  const handleMomentumBegin = () => {
    momentumRunningRef.current = true;
    if (snapTimerRef.current) clearTimeout(snapTimerRef.current);
  };

  const handleMomentumEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    momentumRunningRef.current = false;
    commitOffset(e.nativeEvent.contentOffset.y);
  };

  const handleScrollEndDrag = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offsetY = e.nativeEvent.contentOffset.y;
    if (snapTimerRef.current) clearTimeout(snapTimerRef.current);
    snapTimerRef.current = setTimeout(() => {
      if (!momentumRunningRef.current) {
        const snappedIndex = Math.max(
          0,
          Math.min(options.length - 1, Math.round(offsetY / WHEEL_ITEM_HEIGHT))
        );
        scrollRef.current?.scrollTo({
          y: snappedIndex * WHEEL_ITEM_HEIGHT,
          animated: true,
        });
        commitOffset(snappedIndex * WHEEL_ITEM_HEIGHT);
      }
    }, 80);
  };

  const handleTapItem = (idx: number) => {
    const chosen = options[idx];
    if (!chosen) return;
    if (snapTimerRef.current) clearTimeout(snapTimerRef.current);
    momentumRunningRef.current = false;
    internalUpdateRef.current = chosen.value;
    scrollRef.current?.scrollTo({
      y: idx * WHEEL_ITEM_HEIGHT,
      animated: true,
    });
    if (chosen.value !== value) {
      onChange(chosen.value);
    }
  };

  const justify =
    align === 'left'
      ? 'flex-start'
      : align === 'right'
      ? 'flex-end'
      : 'center';

  return (
    <View
      style={[
        styles.container,
        { width, height: WHEEL_ITEM_HEIGHT * VISIBLE_ROWS },
      ]}
    >
      <Animated.ScrollView
        ref={scrollRef as React.RefObject<React.ComponentRef<typeof ScrollView>>}
        showsVerticalScrollIndicator={false}
        snapToInterval={WHEEL_ITEM_HEIGHT}
        snapToAlignment="start"
        decelerationRate="fast"
        bounces={false}
        overScrollMode="never"
        nestedScrollEnabled
        scrollEventThrottle={16}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: true }
        )}
        onScrollBeginDrag={handleScrollBeginDrag}
        onScrollEndDrag={handleScrollEndDrag}
        onMomentumScrollBegin={handleMomentumBegin}
        onMomentumScrollEnd={handleMomentumEnd}
        contentContainerStyle={{
          paddingVertical: WHEEL_ITEM_HEIGHT * SPACER_COUNT,
        }}
      >
        {options.map((opt, idx) => {
          const center = idx * WHEEL_ITEM_HEIGHT;
          const inputRange = [
            center - WHEEL_ITEM_HEIGHT * 2,
            center - WHEEL_ITEM_HEIGHT,
            center,
            center + WHEEL_ITEM_HEIGHT,
            center + WHEEL_ITEM_HEIGHT * 2,
          ];

          const scale = scrollY.interpolate({
            inputRange,
            outputRange: [0.76, 0.88, 1.06, 0.88, 0.76],
            extrapolate: 'clamp',
          });

          const opacity = scrollY.interpolate({
            inputRange,
            outputRange: [0.22, 0.5, 1, 0.5, 0.22],
            extrapolate: 'clamp',
          });

          const isSelected = idx === selectedIndex;

          return (
            <TouchableOpacity
              key={`${String(opt.value)}-${idx}`}
              activeOpacity={0.8}
              onPress={() => handleTapItem(idx)}
              style={[
                styles.itemRow,
                { height: WHEEL_ITEM_HEIGHT, justifyContent: justify },
              ]}
            >
              <Animated.View style={{ transform: [{ scale }], opacity }}>
                <Text
                  style={[
                    styles.itemText,
                    {
                      color: isSelected ? theme.onAccent : theme.textSecondary,
                      fontWeight: isSelected ? '800' : '600',
                    },
                  ]}
                >
                  {opt.label}
                </Text>
              </Animated.View>
            </TouchableOpacity>
          );
        })}
      </Animated.ScrollView>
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
    fontSize: 20,
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.3,
  },
});
