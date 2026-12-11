import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';
import { COLORS, SPACING } from '../theme/colors';

interface MiniBarChartProps {
  values: readonly number[];
  labels: readonly string[];
  accentColor?: string;
  height?: number;
  highlightIndex?: number;
}

export function MiniBarChart({
  values,
  labels,
  accentColor = COLORS.lime,
  height = 124,
  highlightIndex,
}: MiniBarChartProps) {
  const maxVal = Math.max(...values, 1);
  const activeIndex = highlightIndex ?? values.length - 1;
  const svgWidth = 300;
  const barSlot = svgWidth / values.length;
  const barWidth = Math.min(24, barSlot * 0.56);

  return (
    <View style={styles.container}>
      <Svg width="100%" height={height} viewBox={`0 0 ${svgWidth} ${height}`}>
        {values.map((val, idx) => {
          const barHeight = Math.max(10, (val / maxVal) * (height - 18));
          const x = idx * barSlot + (barSlot - barWidth) / 2;
          const y = height - barHeight - 4;
          const isActive = idx === activeIndex;
          return (
            <React.Fragment key={`${labels[idx]}-${idx}`}>
              <Rect
                x={x}
                y={6}
                width={barWidth}
                height={height - 10}
                rx={barWidth / 2}
                fill={COLORS.surfaceAlt}
              />
              <Rect
                x={x}
                y={y}
                width={barWidth}
                height={barHeight}
                rx={barWidth / 2}
                fill={isActive ? accentColor : `${accentColor}77`}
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
              idx === activeIndex && { color: accentColor, fontWeight: '700' },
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
  container: {
    width: '100%',
  },
  labelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: SPACING.xs,
  },
  label: {
    fontSize: 11,
    color: COLORS.textMuted,
    textAlign: 'center',
  },
});
