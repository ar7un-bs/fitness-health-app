import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { RootStackParamList } from '../types/navigation';
import { RADIUS, SPACING } from '../theme/colors';
import { ScreenContainer } from '../components/ScreenContainer';
import { RingProgress } from '../components/RingProgress';
import { SLEEP_STAGES } from '../data/mockData';
import { useAppContext } from '../context/AppContext';

type Props = NativeStackScreenProps<RootStackParamList, 'WaterSleep'>;

export function WaterSleepScreen({ navigation }: Props) {
  const { theme, profile, waterMl, waterLog, addWater } = useAppContext();
  const waterProgress = Math.min(1, waterMl / profile.waterGoalMl);

  const stageColorMap = {
    accent: theme.accent,
    contrast: theme.barMuted,
    secondary: theme.textSecondary,
    muted: theme.surfaceAlt,
  } as const;

  return (
    <ScreenContainer
      title="Water & Sleep"
      subtitle="Daily hydration & restorative sleep stages"
      onBack={() => navigation.goBack()}
      showThemeToggle
    >
      <View
        style={[
          styles.card,
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}
      >
        <View style={styles.cardHeader}>
          <View>
            <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>
              Hydration Tracker
            </Text>
            <Text style={[styles.cardSub, { color: theme.textSecondary }]}>
              Goal {(profile.waterGoalMl / 1000).toFixed(2)} L / day
            </Text>
          </View>
          <View style={[styles.badge, { backgroundColor: theme.accentSoft }]}>
            <Ionicons name="water-outline" size={14} color={theme.textPrimary} />
            <Text style={[styles.badgeText, { color: theme.textPrimary }]}>
              {Math.round(waterProgress * 100)}%
            </Text>
          </View>
        </View>

        <View style={styles.waterRow}>
          <RingProgress
            size={118}
            strokeWidth={11}
            progress={waterProgress}
            color={theme.accent}
          >
            <Text style={[styles.waterVal, { color: theme.textPrimary }]}>
              {(waterMl / 1000).toFixed(2)}
            </Text>
            <Text style={[styles.waterUnit, { color: theme.textSecondary }]}>
              Liters
            </Text>
          </RingProgress>

          <View style={styles.waterActions}>
            <Text
              style={[styles.waterRemaining, { color: theme.textSecondary }]}
            >
              {Math.max(0, profile.waterGoalMl - waterMl)} ml remaining
            </Text>
            <View style={styles.btnGrid}>
              <TouchableOpacity
                style={[styles.addWaterBtn, { backgroundColor: theme.accent }]}
                onPress={() => addWater(250)}
              >
                <Text
                  style={[styles.addWaterText, { color: theme.onAccent }]}
                >
                  +250 ml
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.addWaterBtn,
                  { backgroundColor: theme.contrastBg },
                ]}
                onPress={() => addWater(500)}
              >
                <Text
                  style={[styles.addWaterText, { color: theme.onContrast }]}
                >
                  +500 ml
                </Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity
              style={[styles.undoBtn, { backgroundColor: theme.surfaceAlt }]}
              onPress={() => addWater(-250)}
            >
              <Text style={[styles.undoText, { color: theme.textSecondary }]}>
                -250 ml adjustment
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.logStrip}>
          {waterLog.slice(0, 4).map((entry) => (
            <View
              key={entry.id}
              style={[
                styles.logChip,
                { backgroundColor: theme.bgElevated, borderColor: theme.border },
              ]}
            >
              <Text style={[styles.logAmount, { color: theme.textPrimary }]}>
                +{entry.amountMl}ml
              </Text>
              <Text style={[styles.logTime, { color: theme.textMuted }]}>
                {entry.time}
              </Text>
            </View>
          ))}
        </View>
      </View>

      <View
        style={[
          styles.card,
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}
      >
        <View style={styles.cardHeader}>
          <View>
            <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>
              Sleep Analysis
            </Text>
            <Text style={[styles.cardSub, { color: theme.textSecondary }]}>
              11:18 PM → 07:00 AM • 7h 42m
            </Text>
          </View>
          <View style={[styles.badge, { backgroundColor: theme.contrastBg }]}>
            <Ionicons name="moon" size={13} color={theme.onContrast} />
            <Text style={[styles.badgeText, { color: theme.onContrast }]}>
              Score 88
            </Text>
          </View>
        </View>

        <View style={styles.stackedBar}>
          {SLEEP_STAGES.map((stage) => (
            <View
              key={stage.label}
              style={{
                flex: stage.pct,
                backgroundColor: stageColorMap[stage.shade],
                height: '100%',
              }}
            />
          ))}
        </View>

        <View style={styles.stagesGrid}>
          {SLEEP_STAGES.map((stage) => (
            <View
              key={stage.label}
              style={[
                styles.stageCard,
                { backgroundColor: theme.bgElevated, borderColor: theme.border },
              ]}
            >
              <View style={styles.stageTop}>
                <View
                  style={[
                    styles.stageDot,
                    { backgroundColor: stageColorMap[stage.shade] },
                  ]}
                />
                <Text
                  style={[styles.stageName, { color: theme.textSecondary }]}
                >
                  {stage.label}
                </Text>
              </View>
              <Text
                style={[styles.stageDuration, { color: theme.textPrimary }]}
              >
                {stage.duration}
              </Text>
              <Text style={[styles.stagePct, { color: theme.textMuted }]}>
                {stage.pct}% of night
              </Text>
            </View>
          ))}
        </View>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    padding: SPACING.lg,
    marginBottom: SPACING.lg,
    gap: SPACING.lg,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  cardSub: {
    fontSize: 12,
    marginTop: 2,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '800',
  },
  waterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.lg,
  },
  waterVal: {
    fontSize: 22,
    fontWeight: '800',
  },
  waterUnit: { fontSize: 11 },
  waterActions: {
    flex: 1,
    gap: SPACING.sm,
  },
  waterRemaining: {
    fontSize: 12,
    fontWeight: '600',
  },
  btnGrid: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  addWaterBtn: {
    flex: 1,
    borderRadius: RADIUS.pill,
    paddingVertical: 10,
    alignItems: 'center',
  },
  addWaterText: {
    fontSize: 13,
    fontWeight: '800',
  },
  undoBtn: {
    borderRadius: RADIUS.pill,
    paddingVertical: 8,
    alignItems: 'center',
  },
  undoText: {
    fontSize: 11,
    fontWeight: '600',
  },
  logStrip: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  logChip: {
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  logAmount: {
    fontSize: 12,
    fontWeight: '700',
  },
  logTime: { fontSize: 10 },
  stackedBar: {
    height: 14,
    borderRadius: 7,
    overflow: 'hidden',
    flexDirection: 'row',
    gap: 2,
  },
  stagesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  stageCard: {
    width: '48.5%',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACING.md,
  },
  stageTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stageDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  stageName: {
    fontSize: 12,
    fontWeight: '700',
  },
  stageDuration: {
    fontSize: 17,
    fontWeight: '800',
    marginTop: 6,
  },
  stagePct: {
    fontSize: 11,
    marginTop: 2,
  },
});
