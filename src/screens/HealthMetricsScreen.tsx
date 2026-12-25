import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types/navigation';
import { RADIUS, SPACING } from '../theme/colors';
import { ScreenContainer } from '../components/ScreenContainer';
import { SegmentedControl } from '../components/SegmentedControl';
import { useAppContext } from '../context/AppContext';

type Props = NativeStackScreenProps<RootStackParamList, 'HealthMetrics'>;
type SectionTab = 'Targets' | 'Body' | 'Guidance';

export function HealthMetricsScreen({ navigation }: Props) {
  const { theme, profile, metricsSummary } = useAppContext();
  const [sectionTab, setSectionTab] = useState<SectionTab>('Targets');

  const computedBmi = useMemo(() => {
    if (metricsSummary?.bmi != null) return metricsSummary.bmi.toFixed(1);
    const hMeters = profile.heightCm / 100;
    return (profile.weightKg / Math.max(0.5, hMeters * hMeters)).toFixed(1);
  }, [metricsSummary, profile.heightCm, profile.weightKg]);

  const bmrDisplay =
    metricsSummary?.bmr != null ? `${Math.round(metricsSummary.bmr)} kcal` : '—';
  const tdeeDisplay =
    metricsSummary?.tdee != null ? `${Math.round(metricsSummary.tdee)} kcal` : '—';
  const calTarget =
    metricsSummary?.daily_calorie_target ?? profile.calorieGoal;

  const tableRows = useMemo(() => {
    if (sectionTab === 'Targets') {
      return [
        { label: 'Daily Calorie Target', value: `${calTarget} kcal` },
        { label: 'Protein Target', value: `${profile.proteinGoalG} g` },
        { label: 'Carbs Target', value: `${profile.carbsGoalG} g` },
        { label: 'Fats Target', value: `${profile.fatGoalG} g` },
        {
          label: 'Hydration Target',
          value: `${((metricsSummary?.water_target_ml ?? profile.waterGoalMl) / 1000).toFixed(2)} L`,
        },
        {
          label: 'Sleep Target',
          value: `${metricsSummary?.sleep_target_hours ?? profile.sleepGoalHours} hrs`,
        },
      ];
    }
    if (sectionTab === 'Body') {
      return [
        { label: 'Body Mass Index (BMI)', value: computedBmi },
        { label: 'Basal Metabolic Rate (BMR)', value: bmrDisplay },
        { label: 'Total Daily Energy (TDEE)', value: tdeeDisplay },
        {
          label: 'Height / Weight',
          value: `${profile.heightCm} cm / ${profile.weightKg} kg`,
        },
        { label: 'Activity Level', value: profile.activityLevel },
      ];
    }
    return [
      {
        label: 'Plan Eligibility',
        value: metricsSummary
          ? metricsSummary.is_eligible
            ? 'Eligible'
            : 'General Wellness Only'
          : 'Standard',
      },
      {
        label: 'Rule Engine Version',
        value: metricsSummary?.rule_version ?? 'v1.0.0',
      },
      { label: 'Diet Setting', value: profile.dietPreference },
      { label: 'Workout Level', value: profile.workoutLevel },
    ];
  }, [
    bmrDisplay,
    calTarget,
    computedBmi,
    metricsSummary,
    profile,
    sectionTab,
    tdeeDisplay,
  ]);

  return (
    <ScreenContainer
      title="Health Metrics"
      subtitle="Mifflin-St Jeor calculations & daily targets"
      onBack={() => navigation.goBack()}
      showThemeToggle
    >
      <View
        style={[
          styles.heroCard,
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}
      >
        <View style={styles.heroTop}>
          <View>
            <Text style={[styles.eyebrow, { color: theme.textSecondary }]}>
              DAILY ENERGY TARGET
            </Text>
            <Text style={[styles.bigCal, { color: theme.textPrimary }]}>
              {calTarget} kcal
            </Text>
          </View>
          <View style={[styles.bmiPill, { backgroundColor: theme.accent }]}>
            <Text style={[styles.bmiText, { color: theme.onAccent }]}>
              BMI {computedBmi}
            </Text>
          </View>
        </View>

        <View style={styles.statStrip}>
          <View
            style={[
              styles.statBox,
              { backgroundColor: theme.bgElevated, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
              BMR
            </Text>
            <Text style={[styles.statVal, { color: theme.textPrimary }]}>
              {bmrDisplay}
            </Text>
          </View>
          <View
            style={[
              styles.statBox,
              { backgroundColor: theme.bgElevated, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
              TDEE
            </Text>
            <Text style={[styles.statVal, { color: theme.textPrimary }]}>
              {tdeeDisplay}
            </Text>
          </View>
        </View>

        {metricsSummary?.note ? (
          <Text style={[styles.noteText, { color: theme.textMuted }]}>
            {metricsSummary.note}
          </Text>
        ) : null}
      </View>

      <View style={styles.pillTabsWrap}>
        <SegmentedControl
          options={['Targets', 'Body', 'Guidance'] as const}
          value={sectionTab}
          onChange={setSectionTab}
          variant="accent"
        />
      </View>

      <View
        style={[
          styles.tableCard,
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}
      >
        {tableRows.map((row, idx) => (
          <View
            key={row.label}
            style={[
              styles.tableRow,
              idx < tableRows.length - 1 && {
                borderBottomWidth: 1,
                borderBottomColor: theme.border,
              },
            ]}
          >
            <Text style={[styles.tableLabel, { color: theme.textSecondary }]}>
              {row.label}
            </Text>
            <Text style={[styles.tableValue, { color: theme.textPrimary }]}>
              {row.value}
            </Text>
          </View>
        ))}
      </View>

      <View style={styles.dualFooter}>
        <TouchableOpacity
          style={[styles.btnPrimary, { backgroundColor: theme.accent }]}
          onPress={() => navigation.navigate('WaterSleep')}
        >
          <Text style={[styles.btnPrimaryText, { color: theme.onAccent }]}>
            Water &amp; Sleep
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.btnSecondary, { backgroundColor: theme.contrastBg }]}
          onPress={() =>
            navigation.navigate('ProfileSetup', { isEditing: true })
          }
        >
          <Text style={[styles.btnSecondaryText, { color: theme.onContrast }]}>
            Update Profile
          </Text>
        </TouchableOpacity>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heroCard: {
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    padding: SPACING.lg,
    marginBottom: SPACING.lg,
    gap: SPACING.md,
  },
  heroTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  bigCal: {
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: -0.8,
    marginTop: 2,
  },
  bmiPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
  },
  bmiText: {
    fontSize: 12,
    fontWeight: '800',
  },
  statStrip: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  statBox: {
    flex: 1,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACING.md,
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  statVal: {
    fontSize: 16,
    fontWeight: '800',
    marginTop: 3,
  },
  noteText: {
    fontSize: 11,
    lineHeight: 16,
  },
  pillTabsWrap: {
    marginBottom: SPACING.lg,
  },
  tableCard: {
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.xl,
  },
  tableRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.md + 2,
  },
  tableLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  tableValue: {
    fontSize: 14,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  dualFooter: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  btnPrimary: {
    flex: 1,
    paddingVertical: 15,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
  },
  btnPrimaryText: {
    fontSize: 14,
    fontWeight: '800',
  },
  btnSecondary: {
    flex: 1,
    paddingVertical: 15,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
  },
  btnSecondaryText: {
    fontSize: 14,
    fontWeight: '700',
  },
});
