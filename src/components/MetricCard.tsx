import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { RADIUS, SPACING } from '../theme/colors';
import { useAppContext } from '../context/AppContext';

interface MetricCardProps {
  title: string;
  subtitle?: string;
  value: string;
  unit?: string;
  delta?: string;
  icon: keyof typeof Ionicons.glyphMap;
  featured?: boolean;
  sparkPoints?: number[];
  onPress?: () => void;
  style?: ViewStyle;
}

export function MetricCard({
  title,
  subtitle,
  value,
  unit,
  delta,
  icon,
  featured = false,
  sparkPoints,
  onPress,
  style,
}: MetricCardProps) {
  const { theme } = useAppContext();

  const textMain = featured ? theme.onAccent : theme.textPrimary;
  const textSub = featured ? 'rgba(18, 21, 16, 0.72)' : theme.textSecondary;
  const iconBg = featured ? theme.onAccent : theme.surfaceAlt;
  const iconColor = featured ? theme.accent : theme.textPrimary;
  const lineColor = featured ? 'rgba(18, 21, 16, 0.55)' : theme.textSecondary;

  const sparkPath =
    sparkPoints && sparkPoints.length > 1
      ? (() => {
          const min = Math.min(...sparkPoints);
          const max = Math.max(...sparkPoints);
          const range = Math.max(1, max - min);
          return sparkPoints
            .map((pt, i) => {
              const x = (i / (sparkPoints.length - 1)) * 34;
              const y = 16 - ((pt - min) / range) * 12;
              return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
            })
            .join(' ');
        })()
      : null;

  const inner = (
    <>
      <View style={styles.topRow}>
        <View style={[styles.iconCircle, { backgroundColor: iconBg }]}>
          <Ionicons name={icon} size={17} color={iconColor} />
        </View>
        <View style={styles.titleCol}>
          <Text style={[styles.title, { color: textMain }]} numberOfLines={1}>
            {title}
          </Text>
          {subtitle ? (
            <Text style={[styles.subtitle, { color: textSub }]} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>

      <View style={styles.bottomRow}>
        <View style={styles.valueBlock}>
          <View style={styles.valueRow}>
            <Text style={[styles.value, { color: textMain }]}>{value}</Text>
            {unit ? (
              <Text style={[styles.unit, { color: textSub }]}>{unit}</Text>
            ) : null}
          </View>
          {delta ? (
            <Text style={[styles.delta, { color: textSub }]} numberOfLines={1}>
              {delta}
            </Text>
          ) : null}
        </View>

        {sparkPath ? (
          <Svg width={36} height={18} viewBox="0 0 36 18">
            <Path
              d={sparkPath}
              stroke={lineColor}
              strokeWidth={1.7}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </Svg>
        ) : (
          <Ionicons name="chevron-forward" size={16} color={textSub} />
        )}
      </View>
    </>
  );

  const cardBody = featured ? (
    <LinearGradient
      colors={[theme.accent, theme.accentDeep]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.card, style]}
    >
      {inner}
    </LinearGradient>
  ) : (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.surface,
          borderWidth: 1,
          borderColor: theme.border,
        },
        style,
      ]}
    >
      {inner}
    </View>
  );

  if (onPress) {
    return (
      <TouchableOpacity activeOpacity={0.85} onPress={onPress} style={styles.touch}>
        {cardBody}
      </TouchableOpacity>
    );
  }

  return cardBody;
}

const styles = StyleSheet.create({
  touch: { flex: 1 },
  card: {
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    flex: 1,
    justifyContent: 'space-between',
    minHeight: 112,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm + 2,
    marginBottom: SPACING.md,
  },
  iconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleCol: {
    flex: 1,
  },
  title: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  subtitle: {
    fontSize: 11,
    marginTop: 1,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 6,
  },
  valueBlock: {
    flex: 1,
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  value: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.6,
  },
  unit: {
    fontSize: 12,
    fontWeight: '600',
  },
  delta: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
});
