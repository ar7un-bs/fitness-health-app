import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types/navigation';
import { RADIUS, SPACING } from '../theme/colors';
import { ScreenContainer } from '../components/ScreenContainer';
import { SegmentedControl } from '../components/SegmentedControl';
import { SparklineChart } from '../components/SparklineChart';
import { HEALTH_METRICS_SERIES } from '../data/mockData';
import { useAppContext } from '../context/AppContext';

type Props = NativeStackScreenProps<RootStackParamList, 'HealthMetrics'>;
type RangeKey = keyof typeof HEALTH_METRICS_SERIES;
type SectionTab = 'Overview' | 'Biometrics' | 'Readiness';

export function HealthMetricsScreen({ navigation }: Props) {
  const { theme, profile } = useAppContext();
  const [range, setRange] = useState<RangeKey>('Today');
  const [sectionTab, setSectionTab] = useState<SectionTab>('Overview');

  const currentData = HEALTH_METRICS_SERIES[range];

  const bmi = useMemo(() => {
    const hMeters = profile.heightCm / 100;
    return (profile.weightKg / (hMeters * hMeters)).toFixed(1);
  }, [profile.heightCm, profile.weightKg]);

  const tableRows = useMemo(() => {
    if (sectionTab === 'Overview') {
      return [
        { label: 'Resting Heart Rate', value: `${currentData.restingHr} bpm` },
        { label: 'HRV Recovery', value: `${currentData.hrvMs} ms` },
        { label: 'Blood Oxygen (SpO2)', value: `${currentData.spo2}%` },
        { label: 'Blood Pressure', value: `${currentData.bp} mmHg` },
      ];
    }
    if (sectionTab === 'Biometrics') {
      return [
        { label: 'Body Mass Index', value: `${bmi} BMI` },
        { label: 'Body Fat Estimate', value: `${currentData.bodyFatPct}%` },
        { label: 'Height / Weight', value: `${profile.heightCm} cm / ${profile.weightKg} kg` },
        { label: 'Target Activity', value: profile.activityLevel },
      ];
    }
    return [
      { label: 'Readiness Score', value: `${currentData.readiness} / 100` },
      { label: 'Autonomic Balance', value: 'Optimal' },
      { label: 'Training Recommendation', value: 'High Intensity OK' },
      { label: 'Recovery Window', value: '8h Sleep Target' },
    ];
  }, [bmi, currentData, profile.activityLevel, profile.heightCm, profile.weightKg, sectionTab]);

  return (
    <ScreenContainer
      title="Health Metrics"
      subtitle="Cardiovascular & biometric telemetry"
      onBack={() => navigation.goBack()}
      showThemeToggle
    >
      {/* Chart Panel matching Screen 2 of reference */}
      <View
        style={[
          styles.chartCard,
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}
      >
        <View style={styles.chartHeader}>
          <View>
            <Text style={[styles.metricTitle, { color: theme.textPrimary }]}>
              Heart Rate
            </Text>
            <Text style={[styles.metricSub, { color: theme.textSecondary }]}>
              Resting {currentData.restingHr} bpm • Readiness {currentData.readiness}%
            </Text>
          </View>
          <View style={styles.valueCol}>
            <Text style={[styles.bigReading, { color: theme.textPrimary }]}>
              72 bpm
            </Text>
            <Text style={[styles.readingDelta, { color: theme.accent }]}>
              +4 ms HRV
            </Text>
          </View>
        </View>

        <SparklineChart
          values={currentData.heartRate}
          labels={currentData.labels}
          color={theme.textPrimary}
        />

        <SegmentedControl
          options={['Today', '7D', '30D'] as const}
          value={range}
          onChange={setRange}
          variant="contrast"
        />
      </View>

      {/* Section Tabs (Overview / Biometrics / Readiness) */}
      <View style={styles.pillTabsWrap}>
        <SegmentedControl
          options={['Overview', 'Biometrics', 'Readiness'] as const}
          value={sectionTab}
          onChange={setSectionTab}
          variant="accent"
        />
      </View>

      {/* Hairline Key-Value Data Table */}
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

      {/* Dual Bottom CTAs */}
      <View style={styles.dualFooter}>
        <TouchableOpacity
          style={[styles.btnPrimary, { backgroundColor: theme.accent }]}
          onPress={() => navigation.navigate('WaterSleep')}
        >
          <Text style={[styles.btnPrimaryText, { color: theme.onAccent }]}>
            Water & Sleep
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.btnSecondary, { backgroundColor: theme.contrastBg }]}
          onPress={() => navigation.navigate('PostureChecker')}
        >
          <Text style={[styles.btnSecondaryText, { color: theme.onContrast }]}>
            Posture Check
          </Text>
        </TouchableOpacity>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  chartCard: {
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    padding: SPACING.lg,
    marginBottom: SPACING.lg,
    gap: SPACING.md,
  },
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  metricTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  metricSub: {
    fontSize: 12,
    marginTop: 2,
  },
  valueCol: {
    alignItems: 'flex-end',
  },
  bigReading: {
    fontSize: 20,
    fontWeight: '800',
  },
  readingDelta: {
    fontSize: 11,
    fontWeight: '700',
    marginTop: 2,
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
    paddingVertical: SPACING.lg,
  },
  tableLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  tableValue: {
    fontSize: 14,
    fontWeight: '700',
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
