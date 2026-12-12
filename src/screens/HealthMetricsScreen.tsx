import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types/navigation';
import { RADIUS, SPACING } from '../theme/colors';
import { ScreenContainer } from '../components/ScreenContainer';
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

        <View style={styles.rangeRow}>
          {(['Today', '7D', '30D'] as const).map((tab) => {
            const active = range === tab;
            return (
              <TouchableOpacity
                key={tab}
                style={[
                  styles.rangeChip,
                  {
                    backgroundColor: active
                      ? theme.contrastBg
                      : theme.bgElevated,
                  },
                ]}
                onPress={() => setRange(tab)}
              >
                <Text
                  style={[
                    styles.rangeText,
                    { color: active ? theme.onContrast : theme.textSecondary },
                  ]}
                >
                  {tab}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Section Tabs (Overview / Biometrics / Readiness) */}
      <View style={styles.pillTabsRow}>
        {(['Overview', 'Biometrics', 'Readiness'] as const).map((tab) => {
          const active = sectionTab === tab;
          return (
            <TouchableOpacity
              key={tab}
              style={[
                styles.pillTab,
                {
                  backgroundColor: active ? theme.accent : theme.surface,
                  borderColor: active ? theme.accent : theme.border,
                },
              ]}
              onPress={() => setSectionTab(tab)}
            >
              <Text
                style={[
                  styles.pillTabText,
                  { color: active ? theme.onAccent : theme.textSecondary },
                ]}
              >
                {tab}
              </Text>
            </TouchableOpacity>
          );
        })}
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
  rangeRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.xs,
  },
  rangeChip: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
  },
  rangeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  pillTabsRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.lg,
  },
  pillTab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    alignItems: 'center',
  },
  pillTabText: {
    fontSize: 12,
    fontWeight: '700',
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
