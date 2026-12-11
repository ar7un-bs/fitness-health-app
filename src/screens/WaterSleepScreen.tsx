import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { RootStackParamList } from '../types/navigation';
import { COLORS, RADIUS, SPACING } from '../theme/colors';
import { ScreenContainer } from '../components/ScreenContainer';
import { RingProgress } from '../components/RingProgress';
import { SLEEP_STAGES } from '../data/mockData';
import { useAppContext } from '../context/AppContext';

type Props = NativeStackScreenProps<RootStackParamList, 'WaterSleep'>;

export function WaterSleepScreen({ navigation }: Props) {
  const { profile, waterMl, waterLog, addWater } = useAppContext();
  const waterProgress = Math.min(1, waterMl / profile.waterGoalMl);

  return (
    <ScreenContainer
      title="Water & Sleep"
      subtitle="Daily hydration balance & restorative sleep"
      onBack={() => navigation.goBack()}
    >
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View>
            <Text style={styles.cardTitle}>Hydration Tracker</Text>
            <Text style={styles.cardSub}>
              Goal {(profile.waterGoalMl / 1000).toFixed(2)} L / day
            </Text>
          </View>
          <View style={styles.cyanBadge}>
            <Ionicons name="water" size={14} color={COLORS.cyan} />
            <Text style={styles.cyanBadgeText}>
              {Math.round(waterProgress * 100)}%
            </Text>
          </View>
        </View>

        <View style={styles.waterRow}>
          <RingProgress
            size={118}
            strokeWidth={11}
            progress={waterProgress}
            color={COLORS.cyan}
          >
            <Text style={styles.waterVal}>{(waterMl / 1000).toFixed(2)}</Text>
            <Text style={styles.waterUnit}>Liters</Text>
          </RingProgress>

          <View style={styles.waterActions}>
            <Text style={styles.waterRemaining}>
              {Math.max(0, profile.waterGoalMl - waterMl)} ml remaining
            </Text>
            <View style={styles.btnGrid}>
              <TouchableOpacity
                style={styles.addWaterBtn}
                onPress={() => addWater(250)}
              >
                <Text style={styles.addWaterText}>+250 ml</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.addWaterBtn}
                onPress={() => addWater(500)}
              >
                <Text style={styles.addWaterText}>+500 ml</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity
              style={styles.undoBtn}
              onPress={() => addWater(-250)}
            >
              <Text style={styles.undoText}>-250 ml adjustment</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.logStrip}>
          {waterLog.slice(0, 4).map((entry) => (
            <View key={entry.id} style={styles.logChip}>
              <Text style={styles.logAmount}>+{entry.amountMl}ml</Text>
              <Text style={styles.logTime}>{entry.time}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View>
            <Text style={styles.cardTitle}>Sleep Analysis</Text>
            <Text style={styles.cardSub}>11:18 PM → 07:00 AM • 7h 42m total</Text>
          </View>
          <View style={styles.violetBadge}>
            <Ionicons name="moon" size={14} color={COLORS.violet} />
            <Text style={styles.violetBadgeText}>Score 88</Text>
          </View>
        </View>

        <View style={styles.stackedBar}>
          {SLEEP_STAGES.map((stage) => (
            <View
              key={stage.label}
              style={{
                flex: stage.pct,
                backgroundColor: stage.color,
                height: '100%',
              }}
            />
          ))}
        </View>

        <View style={styles.stagesGrid}>
          {SLEEP_STAGES.map((stage) => (
            <View key={stage.label} style={styles.stageCard}>
              <View style={styles.stageTop}>
                <View
                  style={[styles.stageDot, { backgroundColor: stage.color }]}
                />
                <Text style={styles.stageName}>{stage.label}</Text>
              </View>
              <Text style={styles.stageDuration}>{stage.duration}</Text>
              <Text style={styles.stagePct}>{stage.pct}% of night</Text>
            </View>
          ))}
        </View>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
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
    color: COLORS.textPrimary,
  },
  cardSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  cyanBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.cyanGlow,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  cyanBadgeText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.cyan,
  },
  waterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.lg,
  },
  waterVal: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  waterUnit: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  waterActions: {
    flex: 1,
    gap: SPACING.sm,
  },
  waterRemaining: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  btnGrid: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  addWaterBtn: {
    flex: 1,
    backgroundColor: COLORS.cyan,
    borderRadius: RADIUS.pill,
    paddingVertical: 10,
    alignItems: 'center',
  },
  addWaterText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.bg,
  },
  undoBtn: {
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: RADIUS.pill,
    paddingVertical: 8,
    alignItems: 'center',
  },
  undoText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  logStrip: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  logChip: {
    backgroundColor: COLORS.bgElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  logAmount: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.cyan,
  },
  logTime: {
    fontSize: 10,
    color: COLORS.textMuted,
  },
  violetBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.violetGlow,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  violetBadgeText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.violet,
  },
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
    backgroundColor: COLORS.bgElevated,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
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
    color: COLORS.textSecondary,
  },
  stageDuration: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginTop: 6,
  },
  stagePct: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 2,
  },
});
