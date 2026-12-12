import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { RADIUS, SPACING } from '../theme/colors';
import { ScreenContainer } from '../components/ScreenContainer';
import { MiniBarChart } from '../components/MiniBarChart';
import { MILESTONE_BADGES, PROGRESS_DATA } from '../data/mockData';
import { useAppContext } from '../context/AppContext';

type PeriodKey = keyof typeof PROGRESS_DATA;

export function ProgressTrackingScreen() {
  const { theme } = useAppContext();
  const [period, setPeriod] = useState<PeriodKey>('Weekly');
  const data = PROGRESS_DATA[period];

  return (
    <ScreenContainer
      title="Progress Tracking"
      subtitle="Consistency streaks & goal milestones"
      hasFloatingDock
      showThemeToggle
    >
      <View
        style={[
          styles.periodSwitch,
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}
      >
        {(['Daily', 'Weekly', 'Monthly'] as const).map((tab) => {
          const active = period === tab;
          return (
            <TouchableOpacity
              key={tab}
              style={[
                styles.periodTab,
                active && { backgroundColor: theme.accent },
              ]}
              onPress={() => setPeriod(tab)}
            >
              <Text
                style={[
                  styles.periodText,
                  { color: active ? theme.onAccent : theme.textSecondary },
                ]}
              >
                {tab}
              </Text>
            </TouchableOpacity>
          );
        })}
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

      <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
        Milestone Achievements
      </Text>
      <View style={styles.badgesGrid}>
        {MILESTONE_BADGES.map((badge) => {
          const isFeat = badge.featured;
          return isFeat ? (
            <LinearGradient
              key={badge.id}
              colors={[theme.accent, theme.accentDeep]}
              style={styles.badgeCard}
            >
              <View
                style={[styles.badgeIcon, { backgroundColor: theme.onAccent }]}
              >
                <Ionicons name="trophy" size={16} color={theme.accent} />
              </View>
              <Text style={[styles.badgeTitle, { color: theme.onAccent }]}>
                {badge.title}
              </Text>
              <Text
                style={[styles.badgeSub, { color: 'rgba(18,21,16,0.74)' }]}
              >
                {badge.subtitle}
              </Text>
            </LinearGradient>
          ) : (
            <View
              key={badge.id}
              style={[
                styles.badgeCard,
                {
                  backgroundColor: theme.surface,
                  borderWidth: 1,
                  borderColor: theme.border,
                },
                !badge.unlocked && { opacity: 0.55 },
              ]}
            >
              <View
                style={[
                  styles.badgeIcon,
                  { backgroundColor: theme.surfaceAlt },
                ]}
              >
                <Ionicons
                  name={badge.unlocked ? 'trophy-outline' : 'lock-closed-outline'}
                  size={16}
                  color={theme.textPrimary}
                />
              </View>
              <Text style={[styles.badgeTitle, { color: theme.textPrimary }]}>
                {badge.title}
              </Text>
              <Text style={[styles.badgeSub, { color: theme.textSecondary }]}>
                {badge.subtitle}
              </Text>
            </View>
          );
        })}
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  periodSwitch: {
    flexDirection: 'row',
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    padding: 4,
    marginBottom: SPACING.lg,
  },
  periodTab: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
  },
  periodText: {
    fontSize: 13,
    fontWeight: '700',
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
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: SPACING.md,
  },
  badgesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  badgeCard: {
    width: '48.5%',
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    gap: 6,
  },
  badgeIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeTitle: {
    fontSize: 13,
    fontWeight: '700',
    marginTop: 2,
  },
  badgeSub: { fontSize: 11 },
});
