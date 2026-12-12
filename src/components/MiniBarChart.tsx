import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';
import { SPACING } from '../theme/colors';
import { useAppContext } from '../context/AppContext';

interface MiniBarChartProps {
  values: readonly number[];
  secondaryValues?: readonly number[];
  labels: readonly string[];
  height?: number;
  highlightIndex?: number;
}

export function MiniBarChart({
  values,
  secondaryValues,
  labels,
  height = 112,
  highlightIndex,
}: MiniBarChartProps) {
  const { theme } = useAppContext();
  const combinedMax = Math.max(
    ...values,
    ...(secondaryValues ?? [0]),
    1
  );
  const activeIndex = highlightIndex ?? values.length - 1;
  const svgWidth = 300;
  const slot = svgWidth / values.length;
  const isPaired = Boolean(secondaryValues && secondaryValues.length === values.length);
  const barWidth = isPaired ? Math.min(11, slot * 0.25) : Math.min(20, slot * 0.48);

  return (
    <View style={styles.container}>
      <Svg width="100%" height={height} viewBox={`0 0 ${svgWidth} ${height}`}>
        {values.map((val, idx) => {
          const h1 = Math.max(10, (val / combinedMax) * (height - 14));
          const y1 = height - h1 - 2;

          if (isPaired && secondaryValues) {
            const val2 = secondaryValues[idx];
            const h2 = Math.max(10, (val2 / combinedMax) * (height - 14));
            const y2 = height - h2 - 2;
            const centerX = idx * slot + slot / 2;
            const x1 = centerX - barWidth - 2;
            const x2 = centerX + 2;

            return (
              <React.Fragment key={`${labels[idx]}-${idx}`}>
                <Rect
                  x={x1}
                  y={y1}
                  width={barWidth}
                  height={h1}
                  rx={barWidth / 2}
                  fill={theme.barMuted}
                />
                <Rect
                  x={x2}
                  y={y2}
                  width={barWidth}
                  height={h2}
                  rx={barWidth / 2}
                  fill={theme.accent}
                />
              </React.Fragment>
            );
          }

          const x = idx * slot + (slot - barWidth) / 2;
          const isActive = idx === activeIndex;
          return (
            <React.Fragment key={`${labels[idx]}-${idx}`}>
              <Rect
                x={x}
                y={4}
                width={barWidth}
                height={height - 8}
                rx={barWidth / 2}
                fill={theme.surfaceAlt}
              />
              <Rect
                x={x}
                y={y1}
                width={barWidth}
                height={h1}
                rx={barWidth / 2}
                fill={isActive ? theme.accent : theme.barMuted}
              />
            </React.Fragment>
          );
        })}
      </Svg>

      <View style={styles.labelsRow}>
        {labels.map((label, idx) => (
          <Text
            key={`${label}-${idx}`}
            style={[
              styles.label,
              { color: theme.textMuted },
              idx === activeIndex && {
                color: theme.textPrimary,
                fontWeight: '700',
              },
            ]}
          >
            {label}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { width: '100%' },
  labelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: SPACING.xs,
  },
  label: {
    fontSize: 11,
    textAlign: 'center',
  },
});
