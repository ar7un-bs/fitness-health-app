import React, { memo, useCallback, useEffect, useRef, useState } from 'react';
import {
  FlatList,
  ListRenderItemInfo,
  NativeScrollEvent,
  NativeSyntheticEvent,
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

interface RowProps {
  label: string;
  distance: number;
  activeColor: string;
  inactiveColor: string;
  justify: 'center' | 'flex-start' | 'flex-end';
  onPress: () => void;
}

const WheelRow = memo(function WheelRow({
  label,
  distance,
  activeColor,
  inactiveColor,
  justify,
  onPress,
}: RowProps) {
  const isCenter = distance === 0;
  const opacity = distance === 0 ? 1 : distance === 1 ? 0.55 : 0.22;

  return (
    <TouchableOpacity
      activeOpacity={0.75}
      onPress={onPress}
      style={[
        styles.itemRow,
        { height: WHEEL_ITEM_HEIGHT, justifyContent: justify },
      ]}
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
  align = 'center',
}: WheelPickerProps<T>) {
  const { theme } = useAppContext();
  const listRef = useRef<FlatList<WheelOption<T>>>(null);

  const selectedIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value)
  );

  const [highlightIndex, setHighlightIndex] = useState(selectedIndex);
  const internalCommitRef = useRef<T | null>(null);
  const isDraggingRef = useRef(false);

  // Sync only when value or options change externally (e.g. unit conversion)
  useEffect(() => {
    if (internalCommitRef.current === value) {
      internalCommitRef.current = null;
      return;
    }
    setHighlightIndex(selectedIndex);
    listRef.current?.scrollToOffset({
      offset: selectedIndex * WHEEL_ITEM_HEIGHT,
      animated: false,
    });
  }, [selectedIndex, options.length, value]);

  const clampIndex = useCallback(
    (rawIdx: number) => Math.max(0, Math.min(options.length - 1, rawIdx)),
    [options.length]
  );

  const commitOffset = useCallback(
    (offsetY: number) => {
      const idx = clampIndex(Math.round(offsetY / WHEEL_ITEM_HEIGHT));
      setHighlightIndex(idx);
      const chosen = options[idx];
      if (chosen && chosen.value !== value) {
        internalCommitRef.current = chosen.value;
        onChange(chosen.value);
      }
    },
    [clampIndex, onChange, options, value]
  );

  const handleScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const idx = clampIndex(
        Math.round(e.nativeEvent.contentOffset.y / WHEEL_ITEM_HEIGHT)
      );
      setHighlightIndex((prev) => (prev === idx ? prev : idx));
    },
    [clampIndex]
  );

  const handleScrollBeginDrag = useCallback(() => {
    isDraggingRef.current = true;
  }, []);

  const handleScrollEndDrag = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      isDraggingRef.current = false;
      const vy = e.nativeEvent.velocity?.y ?? 0;
      if (Math.abs(vy) < 0.05) {
        commitOffset(e.nativeEvent.contentOffset.y);
      }
    },
    [commitOffset]
  );

  const handleMomentumEnd = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      isDraggingRef.current = false;
      commitOffset(e.nativeEvent.contentOffset.y);
    },
    [commitOffset]
  );

  const handleTapItem = useCallback(
    (idx: number) => {
      const clamped = clampIndex(idx);
      const chosen = options[clamped];
      if (!chosen) return;
      setHighlightIndex(clamped);
      listRef.current?.scrollToOffset({
        offset: clamped * WHEEL_ITEM_HEIGHT,
        animated: true,
      });
      if (chosen.value !== value) {
        internalCommitRef.current = chosen.value;
        onChange(chosen.value);
      }
    },
    [clampIndex, onChange, options, value]
  );

  const justify =
    align === 'left'
      ? 'flex-start'
      : align === 'right'
      ? 'flex-end'
      : 'center';

  const getItemLayout = useCallback(
    (_: ArrayLike<WheelOption<T>> | null | undefined, index: number) => ({
      length: WHEEL_ITEM_HEIGHT,
      offset: WHEEL_ITEM_HEIGHT * index,
      index,
    }),
    []
  );

  const renderItem = useCallback(
    ({ item, index }: ListRenderItemInfo<WheelOption<T>>) => (
      <WheelRow
        label={item.label}
        distance={Math.abs(index - highlightIndex)}
        activeColor={theme.onAccent}
        inactiveColor={theme.textSecondary}
        justify={justify}
        onPress={() => handleTapItem(index)}
      />
    ),
    [
      handleTapItem,
      highlightIndex,
      justify,
      theme.onAccent,
      theme.textSecondary,
    ]
  );

  const spacer = <View style={{ height: WHEEL_ITEM_HEIGHT * SPACER_COUNT }} />;

  return (
    <View
      style={[
        styles.container,
        { width, height: WHEEL_ITEM_HEIGHT * VISIBLE_ROWS },
      ]}
    >
      <FlatList
        ref={listRef}
        data={options}
        keyExtractor={(item, idx) => `${String(item.value)}-${idx}`}
        renderItem={renderItem}
        getItemLayout={getItemLayout}
        initialScrollIndex={selectedIndex}
        ListHeaderComponent={spacer}
        ListFooterComponent={spacer}
        showsVerticalScrollIndicator={false}
        snapToInterval={WHEEL_ITEM_HEIGHT}
        snapToAlignment="start"
        decelerationRate="fast"
        bounces={false}
        overScrollMode="never"
        nestedScrollEnabled
        windowSize={7}
        maxToRenderPerBatch={12}
        initialNumToRender={12}
        removeClippedSubviews={false}
        scrollEventThrottle={16}
        onScroll={handleScroll}
        onScrollBeginDrag={handleScrollBeginDrag}
        onScrollEndDrag={handleScrollEndDrag}
        onMomentumScrollEnd={handleMomentumEnd}
      />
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
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.3,
    textAlign: 'center',
  },
});
