import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { WorkoutCategory } from '../types/health';
import { COLORS, RADIUS, SPACING } from '../theme/colors';
import { ScreenContainer } from '../components/ScreenContainer';
import { useAppContext } from '../context/AppContext';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;
const CATEGORIES: ('All' | WorkoutCategory)[] = [
  'All',
  'Strength',
  'HIIT',
  'Cardio',
  'Mobility',
];

export function WorkoutPlanScreen() {
  const { exercises, toggleExerciseCompleted } = useAppContext();
  const [selectedDay, setSelectedDay] = useState<(typeof DAYS)[number]>('Thu');
  const [category, setCategory] = useState<'All' | WorkoutCategory>('All');
  const [timerActive, setTimerActive] = useState(false);
  const [seconds, setSeconds] = useState(1420);

  useEffect(() => {
    if (!timerActive) return;
    const id = setInterval(() => {
      setSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [timerActive]);

  const formattedTime = useMemo(() => {
    const mins = Math.floor(seconds / 60)
      .toString()
      .padStart(2, '0');
    const secs = (seconds % 60).toString().padStart(2, '0');
    return `${mins}:${secs}`;
  }, [seconds]);

  const filtered = useMemo(
    () =>
      category === 'All'
        ? exercises
        : exercises.filter((e) => e.category === category),
    [category, exercises]
  );

  const completedCount = exercises.filter((e) => e.completed).length;
  const pct = Math.round((completedCount / Math.max(1, exercises.length)) * 100);

  return (
    <ScreenContainer
      title="Workout Plan"
      subtitle="Adaptive split & live session timer"
    >
      <View style={styles.daysRow}>
        {DAYS.map((day) => {
          const active = day === selectedDay;
          return (
            <TouchableOpacity
              key={day}
              style={[styles.dayPill, active && styles.dayPillActive]}
              onPress={() => setSelectedDay(day)}
            >
              <Text style={[styles.dayText, active && styles.dayTextActive]}>
                {day}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <LinearGradient
        colors={['#1E2738', '#141B27']}
        style={styles.sessionBanner}
      >
        <View style={styles.sessionTop}>
          <View>
            <Text style={styles.sessionEyebrow}>{selectedDay} • FOCUS SESSION</Text>
            <Text style={styles.sessionTitle}>Upper Body & Conditioning</Text>
          </View>
          <View style={styles.pctBadge}>
            <Text style={styles.pctText}>{pct}%</Text>
          </View>
        </View>

        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${pct}%` }]} />
        </View>

        <View style={styles.timerRow}>
          <View style={styles.timerDisplay}>
            <Ionicons name="timer-outline" size={18} color={COLORS.lime} />
            <Text style={styles.timerValue}>{formattedTime}</Text>
          </View>
          <View style={styles.timerBtns}>
            <TouchableOpacity
              style={styles.playBtn}
              onPress={() => setTimerActive((prev) => !prev)}
            >
              <Ionicons
                name={timerActive ? 'pause' : 'play'}
                size={16}
                color={COLORS.bg}
              />
              <Text style={styles.playText}>
                {timerActive ? 'Pause' : 'Start Timer'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.resetBtn}
              onPress={() => {
                setTimerActive(false);
                setSeconds(0);
              }}
            >
              <Ionicons name="refresh" size={16} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </View>
        </View>
      </LinearGradient>

      <View style={styles.filterRow}>
        {CATEGORIES.map((cat) => {
          const active = cat === category;
          return (
            <TouchableOpacity
              key={cat}
              style={[styles.filterChip, active && styles.filterChipActive]}
              onPress={() => setCategory(cat)}
            >
              <Text
                style={[styles.filterText, active && styles.filterTextActive]}
              >
                {cat}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={styles.list}>
        {filtered.map((item) => (
          <TouchableOpacity
            key={item.id}
            style={[styles.exCard, item.completed && styles.exCardDone]}
            onPress={() => toggleExerciseCompleted(item.id)}
            activeOpacity={0.82}
          >
            <View
              style={[
                styles.checkCircle,
                item.completed && {
                  backgroundColor: COLORS.lime,
                  borderColor: COLORS.lime,
                },
              ]}
            >
              {item.completed ? (
                <Ionicons name="checkmark" size={14} color={COLORS.bg} />
              ) : null}
            </View>
            <View style={styles.exBody}>
              <View style={styles.exTop}>
                <Text style={styles.exCategory}>{item.category}</Text>
                <Text style={styles.exMeta}>
                  {item.durationMin}m • {item.calories} kcal
                </Text>
              </View>
              <Text style={styles.exName}>{item.name}</Text>
              <Text style={styles.exTarget}>
                {item.targetMuscle} • {item.setsReps}
              </Text>
            </View>
          </TouchableOpacity>
        ))}
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  daysRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SPACING.lg,
  },
  dayPill: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayPillActive: {
    backgroundColor: COLORS.lime,
    borderColor: COLORS.lime,
  },
  dayText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  dayTextActive: {
    color: COLORS.bg,
  },
  sessionBanner: {
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    padding: SPACING.lg,
    marginBottom: SPACING.lg,
    gap: SPACING.md,
  },
  sessionTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sessionEyebrow: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.amber,
    letterSpacing: 0.7,
  },
  sessionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginTop: 2,
  },
  pctBadge: {
    backgroundColor: COLORS.limeGlow,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  pctText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.lime,
  },
  progressTrack: {
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.surfaceAlt,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.lime,
    borderRadius: 4,
  },
  timerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  timerDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  timerValue: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  timerBtns: {
    flexDirection: 'row',
    gap: 8,
  },
  playBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.lime,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
  },
  playText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.bg,
  },
  resetBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  filterChip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterChipActive: {
    backgroundColor: COLORS.amber,
    borderColor: COLORS.amber,
  },
  filterText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  filterTextActive: {
    color: COLORS.bg,
    fontWeight: '800',
  },
  list: {
    gap: SPACING.sm,
  },
  exCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
  },
  exCardDone: {
    borderColor: 'rgba(184, 255, 60, 0.35)',
  },
  checkCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: COLORS.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  exBody: {
    flex: 1,
  },
  exTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  exCategory: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.amber,
  },
  exMeta: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  exName: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: 2,
  },
  exTarget: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
});
