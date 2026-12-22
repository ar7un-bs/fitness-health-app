import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
}

interface RowProps {
  label: string;
  distance: number;
  activeColor: string;
  inactiveColor: string;
  onPress: () => void;
}

const WheelRow = memo(function WheelRow({
  label,
  distance,
  activeColor,
  inactiveColor,
  onPress,
}: RowProps) {
  const isCenter = distance === 0;
  const opacity = distance === 0 ? 1 : distance === 1 ? 0.55 : 0.22;

  return (
    <TouchableOpacity
      activeOpacity={0.75}
      onPress={onPress}
      style={[styles.itemRow, { height: WHEEL_ITEM_HEIGHT }]}
    >
      <Text
        numberOfLines={1}
        style={[
          styles.itemText,
          {
            color: isCenter ? activeColor : inactiveColor,
            opacity,
          },
        ]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
});

export function WheelPicker<T extends string | number>({
  options,
  value,
  onChange,
  width = 88,
}: WheelPickerProps<T>) {
  const { theme } = useAppContext();
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const selectedIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value)
  );

  const [highlightIndex, setHighlightIndex] = useState(selectedIndex);
  const lastCommittedValueRef = useRef<T>(value);
  const isDraggingRef = useRef(false);
  const isMomentumRef = useRef(false);
  const isTapAnimatingRef = useRef(false);
  const hasInitializedScrollRef = useRef(false);
  const settleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const snapOffsets = useMemo(
    () => options.map((_, i) => i * WHEEL_ITEM_HEIGHT),
    [options]
  );

  const clampIndex = useCallback(
    (rawIdx: number) => Math.max(0, Math.min(options.length - 1, rawIdx)),
    [options.length]
  );

  const scrollToIndexImmediate = useCallback((idx: number) => {
    scrollRef.current?.scrollTo({
      y: idx * WHEEL_ITEM_HEIGHT,
      animated: false,
    });
  }, []);

  // Only reposition when `value` changes externally (e.g. unit conversion)
  useEffect(() => {
    if (lastCommittedValueRef.current === value) {
      return;
    }
    lastCommittedValueRef.current = value;
    setHighlightIndex(selectedIndex);
    if (hasInitializedScrollRef.current) {
      scrollToIndexImmediate(selectedIndex);
    }
  }, [selectedIndex, value, scrollToIndexImmediate]);

  useEffect(() => {
    return () => {
      if (settleTimerRef.current) clearTimeout(settleTimerRef.current);
      if (tapTimerRef.current) clearTimeout(tapTimerRef.current);
    };
  }, []);

  const syncInitialPosition = useCallback(() => {
    if (!hasInitializedScrollRef.current) {
      hasInitializedScrollRef.current = true;
      scrollToIndexImmediate(selectedIndex);
    }
  }, [selectedIndex, scrollToIndexImmediate]);

  const commitSettledOffset = useCallback(
    (rawOffsetY: number) => {
      const idx = clampIndex(Math.round(rawOffsetY / WHEEL_ITEM_HEIGHT));
      const targetY = idx * WHEEL_ITEM_HEIGHT;
      if (Math.abs(rawOffsetY - targetY) > 1) {
        scrollRef.current?.scrollTo({ y: targetY, animated: true });
      }
      setHighlightIndex(idx);
      const chosen = options[idx];
      if (chosen && chosen.value !== lastCommittedValueRef.current) {
        lastCommittedValueRef.current = chosen.value;
        onChange(chosen.value);
      }
    },
    [clampIndex, onChange, options]
  );

  const handleScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (isTapAnimatingRef.current) return;
      const offsetY = e.nativeEvent.contentOffset.y;
      const idx = clampIndex(Math.round(offsetY / WHEEL_ITEM_HEIGHT));
      setHighlightIndex((prev) => (prev === idx ? prev : idx));
    },
    [clampIndex]
  );

  const handleScrollBeginDrag = useCallback(() => {
    isDraggingRef.current = true;
    isMomentumRef.current = false;
    isTapAnimatingRef.current = false;
    if (settleTimerRef.current) clearTimeout(settleTimerRef.current);
    if (tapTimerRef.current) clearTimeout(tapTimerRef.current);
  }, []);

  const handleMomentumBegin = useCallback(() => {
    isMomentumRef.current = true;
    if (settleTimerRef.current) clearTimeout(settleTimerRef.current);
  }, []);

  const handleMomentumEnd = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      isDraggingRef.current = false;
      isMomentumRef.current = false;
      commitSettledOffset(e.nativeEvent.contentOffset.y);
    },
    [commitSettledOffset]
  );

  const handleScrollEndDrag = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      isDraggingRef.current = false;
      const offsetY = e.nativeEvent.contentOffset.y;
      if (settleTimerRef.current) clearTimeout(settleTimerRef.current);
      settleTimerRef.current = setTimeout(() => {
        if (!isMomentumRef.current && !isDraggingRef.current) {
          commitSettledOffset(offsetY);
        }
      }, 95);
    },
    [commitSettledOffset]
  );

  const handleTapItem = useCallback(
    (idx: number) => {
      const clamped = clampIndex(idx);
      const chosen = options[clamped];
      if (!chosen) return;
      if (settleTimerRef.current) clearTimeout(settleTimerRef.current);
      if (tapTimerRef.current) clearTimeout(tapTimerRef.current);

      isMomentumRef.current = false;
      isDraggingRef.current = false;
      isTapAnimatingRef.current = true;
      setHighlightIndex(clamped);

      scrollRef.current?.scrollTo({
        y: clamped * WHEEL_ITEM_HEIGHT,
        animated: true,
      });

      if (chosen.value !== lastCommittedValueRef.current) {
        lastCommittedValueRef.current = chosen.value;
        onChange(chosen.value);
      }

      tapTimerRef.current = setTimeout(() => {
        isTapAnimatingRef.current = false;
      }, 320);
    },
    [clampIndex, onChange, options]
  );

  return (
    <View
      style={[
        styles.container,
        { width, height: WHEEL_ITEM_HEIGHT * VISIBLE_ROWS },
      ]}
    >
      <ScrollView
        ref={scrollRef}
        onLayout={syncInitialPosition}
        onContentSizeChange={syncInitialPosition}
        showsVerticalScrollIndicator={false}
        snapToOffsets={snapOffsets}
        decelerationRate="normal"
        bounces={false}
        overScrollMode="never"
        nestedScrollEnabled
        scrollEventThrottle={16}
        onScroll={handleScroll}
        onScrollBeginDrag={handleScrollBeginDrag}
        onScrollEndDrag={handleScrollEndDrag}
        onMomentumScrollBegin={handleMomentumBegin}
        onMomentumScrollEnd={handleMomentumEnd}
        contentContainerStyle={{
          paddingVertical: WHEEL_ITEM_HEIGHT * SPACER_COUNT,
        }}
      >
        {options.map((opt, idx) => (
          <WheelRow
            key={`${String(opt.value)}-${idx}`}
            label={opt.label}
            distance={Math.abs(idx - highlightIndex)}
            activeColor={theme.onAccent}
            inactiveColor={theme.textSecondary}
            onPress={() => handleTapItem(idx)}
          />
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
  },
  itemRow: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemText: {
    fontSize: 21,
    lineHeight: 25,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.3,
    textAlign: 'center',
    textAlignVertical: 'center',
    includeFontPadding: false,
  },
});
