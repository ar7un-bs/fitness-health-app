import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { RADIUS, SPACING } from '../theme/colors';
import { ScreenContainer } from '../components/ScreenContainer';
import { SegmentedControl } from '../components/SegmentedControl';
import { MiniBarChart } from '../components/MiniBarChart';
import { PROGRESS_DATA } from '../data/mockData';
import { useAppContext } from '../context/AppContext';

type PeriodKey = keyof typeof PROGRESS_DATA;

export function ProgressTrackingScreen() {
  const { theme } = useAppContext();
  const [period, setPeriod] = useState<PeriodKey>('Weekly');
  const data = PROGRESS_DATA[period];

  return (
    <ScreenContainer
      title="Progress Tracking"
      subtitle="Consistency streaks & goal metrics"
      hasFloatingDock
      showThemeToggle
    >
      <View style={styles.periodWrap}>
        <SegmentedControl
          options={['Daily', 'Weekly', 'Monthly'] as const}
          value={period}
          onChange={setPeriod}
        />
      </View>

      <View style={styles.kpiRow}>
        <View
          style={[
            styles.kpiCard,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.kpiLabel, { color: theme.textSecondary }]}>
            Completion
          </Text>
          <Text style={[styles.kpiVal, { color: theme.textPrimary }]}>
            {data.goalCompletion}%
          </Text>
          <Text style={[styles.kpiSub, { color: theme.textMuted }]}>
            Target rate
          </Text>
        </View>
        <View
          style={[
            styles.kpiCard,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.kpiLabel, { color: theme.textSecondary }]}>
            Weight
          </Text>
          <Text style={[styles.kpiVal, { color: theme.textPrimary }]}>
            {data.weightTrend}
          </Text>
          <Text style={[styles.kpiSub, { color: theme.textMuted }]}>
            Lean trend
          </Text>
        </View>
        <LinearGradient
          colors={[theme.accent, theme.accentDeep]}
          style={styles.kpiCard}
        >
          <Text style={[styles.kpiLabel, { color: 'rgba(18,21,16,0.72)' }]}>
            Streak
          </Text>
          <Text style={[styles.kpiVal, { color: theme.onAccent }]}>
            {data.streakDays}d
          </Text>
          <Text style={[styles.kpiSub, { color: 'rgba(18,21,16,0.72)' }]}>
            Active run
          </Text>
        </LinearGradient>
      </View>

      <View
        style={[
          styles.chartCard,
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}
      >
        <View style={styles.chartHeader}>
          <Text style={[styles.chartTitle, { color: theme.textPrimary }]}>
            Step & Burn Volume ({period})
          </Text>
          <Text style={[styles.chartHint, { color: theme.textMuted }]}>
            Steps vs Pace
          </Text>
        </View>
        <MiniBarChart
          values={data.steps}
          labels={data.labels}
          highlightIndex={(data.steps as readonly number[]).indexOf(
            Math.max(...data.steps)
          )}
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  periodWrap: {
    marginBottom: SPACING.lg,
  },
  kpiRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.lg,
  },
  kpiCard: {
    flex: 1,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: 'transparent',
    padding: SPACING.md,
  },
  kpiLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  kpiVal: {
    fontSize: 20,
    fontWeight: '800',
    marginTop: 4,
  },
  kpiSub: {
    fontSize: 10,
    marginTop: 2,
  },
  chartCard: {
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    padding: SPACING.lg,
    marginBottom: SPACING.lg,
  },
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  chartTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  chartHint: { fontSize: 11 },
});
