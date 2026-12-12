import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Line,
  LinearGradient,
  Path,
  Stop,
} from 'react-native-svg';
import { SPACING } from '../theme/colors';
import { useAppContext } from '../context/AppContext';

interface SparklineChartProps {
  values: readonly number[];
  labels: readonly string[];
  color?: string;
  height?: number;
}

export function SparklineChart({
  values,
  labels,
  color,
  height = 136,
}: SparklineChartProps) {
  const { theme } = useAppContext();
  const lineColor = color ?? theme.textPrimary;
  const width = 310;
  const padX = 14;
  const padY = 18;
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
    .map(
      (pt, idx) =>
        `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`
    )
    .join(' ');

  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${
    height - 4
  } L ${points[0].x.toFixed(1)} ${height - 4} Z`;

  const last = points[points.length - 1];

  return (
    <View>
      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
        <Defs>
          <LinearGradient id="brandSparkFill" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={theme.accent} stopOpacity="0.18" />
            <Stop offset="100%" stopColor={theme.accent} stopOpacity="0.0" />
          </LinearGradient>
        </Defs>

        {[0.25, 0.55, 0.85].map((ratio, idx) => (
          <Line
            key={`grid-${idx}`}
            x1={padX}
            y1={height * ratio}
            x2={width - padX}
            y2={height * ratio}
            stroke={theme.border}
            strokeWidth={1}
            strokeDasharray="3 4"
          />
        ))}

        <Line
          x1={last.x}
          y1={last.y}
          x2={last.x}
          y2={height - 6}
          stroke={theme.accent}
          strokeWidth={1.5}
          strokeDasharray="3 3"
        />

        <Path d={areaPath} fill="url(#brandSparkFill)" />
        <Path
          d={linePath}
          stroke={lineColor}
          strokeWidth={2.2}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />

        <Circle
          cx={last.x}
          cy={last.y}
          r={5}
          fill={theme.accent}
          stroke={theme.bg}
          strokeWidth={2}
        />
      </Svg>

      <View style={styles.labelsRow}>
        {labels.map((label, idx) => (
          <Text
            key={`${label}-${idx}`}
            style={[styles.label, { color: theme.textMuted }]}
          >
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
  },
});
