import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { COLORS, SPACING } from '../theme/colors';

interface SparklineChartProps {
  values: readonly number[];
  labels: readonly string[];
  color?: string;
  height?: number;
}

export function SparklineChart({
  values,
  labels,
  color = COLORS.coral,
  height = 130,
}: SparklineChartProps) {
  const width = 310;
  const padX = 14;
  const padY = 16;
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const range = Math.max(1, maxVal - minVal);

  const points = values.map((v, i) => {
    const x =
      values.length === 1
        ? width / 2
        : padX + (i / (values.length - 1)) * (width - padX * 2);
    const y =
      height - padY - ((v - minVal) / range) * (height - padY * 2);
    return { x, y, v };
  });

  const linePath = points
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');

  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${height - 4} L ${points[0].x.toFixed(1)} ${height - 4} Z`;

  return (
    <View>
      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
        <Defs>
          <LinearGradient id="sparkFill" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={color} stopOpacity="0.32" />
            <Stop offset="100%" stopColor={color} stopOpacity="0.0" />
          </LinearGradient>
        </Defs>
        <Path d={areaPath} fill="url(#sparkFill)" />
        <Path
          d={linePath}
          stroke={color}
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        {points.map((pt, idx) => (
          <Circle
            key={`pt-${idx}`}
            cx={pt.x}
            cy={pt.y}
            r={idx === points.length - 1 ? 5 : 3.5}
            fill={idx === points.length - 1 ? COLORS.textPrimary : color}
            stroke={color}
            strokeWidth={2}
          />
        ))}
      </Svg>
      <View style={styles.labelsRow}>
        {labels.map((label, idx) => (
          <Text key={`${label}-${idx}`} style={styles.label}>
            {label}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  labelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.xs,
    marginTop: 4,
  },
  label: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
});
