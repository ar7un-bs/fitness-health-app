import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { RootStackParamList } from '../types/navigation';
import { COLORS, RADIUS, SPACING } from '../theme/colors';
import { ScreenContainer } from '../components/ScreenContainer';
import { MetricCard } from '../components/MetricCard';
import { SparklineChart } from '../components/SparklineChart';
import { HEALTH_METRICS_SERIES } from '../data/mockData';
import { useAppContext } from '../context/AppContext';

type Props = NativeStackScreenProps<RootStackParamList, 'HealthMetrics'>;
type RangeKey = keyof typeof HEALTH_METRICS_SERIES;

export function HealthMetricsScreen({ navigation }: Props) {
  const { profile } = useAppContext();
  const [range, setRange] = useState<RangeKey>('Today');

  const currentData = HEALTH_METRICS_SERIES[range];

  const bmi = useMemo(() => {
    const hMeters = profile.heightCm / 100;
    return (profile.weightKg / (hMeters * hMeters)).toFixed(1);
  }, [profile.heightCm, profile.weightKg]);

  return (
    <ScreenContainer
      title="Health Metrics"
      subtitle="Cardiovascular, recovery & body composition"
      onBack={() => navigation.goBack()}
    >
      <View style={styles.rangeSwitch}>
        {(['Today', '7D', '30D'] as const).map((tab) => {
          const active = range === tab;
          return (
            <TouchableOpacity
              key={tab}
              style={[styles.rangeTab, active && styles.rangeTabActive]}
              onPress={() => setRange(tab)}
            >
              <Text style={[styles.rangeText, active && styles.rangeTextActive]}>
                {tab}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={styles.chartCard}>
        <View style={styles.chartHeader}>
          <View>
            <Text style={styles.chartTitle}>Heart Rate Trend</Text>
            <Text style={styles.chartSub}>
              Resting {currentData.restingHr} bpm • Readiness {currentData.readiness}%
            </Text>
          </View>
          <View style={styles.livePill}>
            <View style={styles.liveDot} />
            <Text style={styles.liveText}>72 bpm</Text>
          </View>
        </View>

        <SparklineChart
          values={currentData.heartRate}
          labels={currentData.labels}
          color={COLORS.coral}
        />
      </View>

      <View style={styles.gridRow}>
        <MetricCard
          title="HRV Recovery"
          value={`${currentData.hrvMs}`}
          unit="ms"
          subtitle="Autonomic balance optimal"
          icon="pulse"
          accentColor={COLORS.emerald}
          glowColor={COLORS.emeraldGlow}
          badgeText="+4 ms"
        />
        <MetricCard
          title="Blood Oxygen"
          value={`${currentData.spo2}`}
          unit="%"
          subtitle="SpO2 saturation steady"
          icon="water"
          accentColor={COLORS.cyan}
          glowColor={COLORS.cyanGlow}
          badgeText="Optimal"
        />
      </View>

      <View style={styles.gridRow}>
        <MetricCard
          title="Blood Pressure"
          value={currentData.bp}
          unit="mmHg"
          subtitle="Measured 08:30 AM"
          icon="fitness"
          accentColor={COLORS.violet}
          glowColor={COLORS.violetGlow}
          badgeText="Normal"
        />
        <MetricCard
          title="Body Mass Index"
          value={bmi}
          unit="BMI"
          subtitle={`Body fat ${currentData.bodyFatPct}%`}
          icon="body"
          accentColor={COLORS.lime}
          glowColor={COLORS.limeGlow}
          badgeText="Healthy"
        />
      </View>

      <View style={styles.insightCard}>
        <View style={styles.insightIcon}>
          <Ionicons name="sparkles" size={18} color={COLORS.lime} />
        </View>
        <View style={styles.insightBody}>
          <Text style={styles.insightTitle}>Recovery Readiness: {currentData.readiness}/100</Text>
          <Text style={styles.insightDesc}>
            Your HRV and resting heart rate indicate strong parasympathetic
            recovery. Green-light for high-intensity strength or HIIT today.
          </Text>
        </View>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  rangeSwitch: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 4,
    marginBottom: SPACING.lg,
  },
  rangeTab: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
  },
  rangeTabActive: {
    backgroundColor: COLORS.lime,
  },
  rangeText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  rangeTextActive: {
    color: COLORS.bg,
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
    alignItems: 'flex-start',
    marginBottom: SPACING.md,
  },
  chartTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  chartSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.coralGlow,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.coral,
  },
  liveText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.coral,
  },
  gridRow: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginBottom: SPACING.md,
  },
  insightCard: {
    flexDirection: 'row',
    gap: SPACING.md,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    padding: SPACING.lg,
    marginTop: SPACING.xs,
  },
  insightIcon: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.limeGlow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  insightBody: {
    flex: 1,
  },
  insightTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  insightDesc: {
    fontSize: 12,
    lineHeight: 18,
    color: COLORS.textSecondary,
  },
});
