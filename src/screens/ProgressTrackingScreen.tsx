import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SPACING } from '../theme/colors';
import { ScreenContainer } from '../components/ScreenContainer';
import { MiniBarChart } from '../components/MiniBarChart';
import { MILESTONE_BADGES, PROGRESS_DATA } from '../data/mockData';

type PeriodKey = keyof typeof PROGRESS_DATA;

export function ProgressTrackingScreen() {
  const [period, setPeriod] = useState<PeriodKey>('Weekly');
  const data = PROGRESS_DATA[period];

  return (
    <ScreenContainer
      title="Progress Tracking"
      subtitle="Consistency streaks, goals & milestone badges"
    >
      <View style={styles.periodSwitch}>
        {(['Daily', 'Weekly', 'Monthly'] as const).map((tab) => {
          const active = period === tab;
          return (
            <TouchableOpacity
              key={tab}
              style={[styles.periodTab, active && styles.periodTabActive]}
              onPress={() => setPeriod(tab)}
            >
              <Text
                style={[styles.periodText, active && styles.periodTextActive]}
              >
                {tab}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={styles.kpiRow}>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>Goal Completion</Text>
          <Text style={[styles.kpiVal, { color: COLORS.lime }]}>
            {data.goalCompletion}%
          </Text>
          <Text style={styles.kpiSub}>Target adherence</Text>
        </View>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>Weight Delta</Text>
          <Text style={[styles.kpiVal, { color: COLORS.emerald }]}>
            {data.weightTrend}
          </Text>
          <Text style={styles.kpiSub}>Steady lean trend</Text>
        </View>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>Active Streak</Text>
          <Text style={[styles.kpiVal, { color: COLORS.amber }]}>
            {data.streakDays}d
          </Text>
          <Text style={styles.kpiSub}>Unbroken streak</Text>
        </View>
      </View>

      <View style={styles.chartCard}>
        <View style={styles.chartHeader}>
          <Text style={styles.chartTitle}>Step Volume ({period})</Text>
          <Text style={styles.chartHint}>Peak highlighted</Text>
        </View>
        <MiniBarChart
          values={data.steps}
          labels={data.labels}
          accentColor={COLORS.lime}
          highlightIndex={(data.steps as readonly number[]).indexOf(
            Math.max(...data.steps)
          )}
        />
      </View>

      <View style={styles.chartCard}>
        <View style={styles.chartHeader}>
          <Text style={styles.chartTitle}>Calorie Burn ({period})</Text>
          <Text style={styles.chartHint}>Active + BMR</Text>
        </View>
        <MiniBarChart
          values={data.calories}
          labels={data.labels}
          accentColor={COLORS.cyan}
          highlightIndex={(data.calories as readonly number[]).indexOf(
            Math.max(...data.calories)
          )}
        />
      </View>

      <Text style={styles.sectionTitle}>Milestone Achievements</Text>
      <View style={styles.badgesGrid}>
        {MILESTONE_BADGES.map((badge) => (
          <View
            key={badge.id}
            style={[
              styles.badgeCard,
              !badge.unlocked && styles.badgeCardLocked,
            ]}
          >
            <View
              style={[
                styles.badgeIcon,
                { backgroundColor: `${badge.accent}22` },
              ]}
            >
              <Ionicons
                name={badge.unlocked ? 'trophy' : 'lock-closed'}
                size={18}
                color={badge.unlocked ? badge.accent : COLORS.textMuted}
              />
            </View>
            <Text style={styles.badgeTitle}>{badge.title}</Text>
            <Text style={styles.badgeSub}>{badge.subtitle}</Text>
          </View>
        ))}
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  periodSwitch: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 4,
    marginBottom: SPACING.lg,
  },
  periodTab: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
  },
  periodTabActive: {
    backgroundColor: COLORS.lime,
  },
  periodText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  periodTextActive: {
    color: COLORS.bg,
  },
  kpiRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.lg,
  },
  kpiCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.md,
  },
  kpiLabel: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  kpiVal: {
    fontSize: 20,
    fontWeight: '800',
    marginTop: 4,
  },
  kpiSub: {
    fontSize: 10,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  chartCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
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
    color: COLORS.textPrimary,
  },
  chartHint: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: SPACING.md,
  },
  badgesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  badgeCard: {
    width: '48.5%',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.md,
    gap: 6,
  },
  badgeCardLocked: {
    opacity: 0.55,
  },
  badgeIcon: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: 2,
  },
  badgeSub: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
});
