import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { WorkoutCategory } from '../types/health';
import { RADIUS, SPACING } from '../theme/colors';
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
  const { theme, exercises, toggleExerciseCompleted } = useAppContext();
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
      subtitle="Training split & live session timer"
      hasFloatingDock
      showThemeToggle
    >
      <View style={styles.daysRow}>
        {DAYS.map((day) => {
          const active = day === selectedDay;
          return (
            <TouchableOpacity
              key={day}
              style={[
                styles.dayPill,
                {
                  backgroundColor: active ? theme.accent : theme.surface,
                  borderColor: active ? theme.accent : theme.border,
                },
              ]}
              onPress={() => setSelectedDay(day)}
            >
              <Text
                style={[
                  styles.dayText,
                  { color: active ? theme.onAccent : theme.textSecondary },
                ]}
              >
                {day}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View
        style={[
          styles.sessionBanner,
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}
      >
        <View style={styles.sessionTop}>
          <View>
            <Text style={[styles.sessionEyebrow, { color: theme.textSecondary }]}>
              {selectedDay.toUpperCase()} • FOCUS SESSION
            </Text>
            <Text style={[styles.sessionTitle, { color: theme.textPrimary }]}>
              Upper Body & Conditioning
            </Text>
          </View>
          <View
            style={[styles.pctBadge, { backgroundColor: theme.accentSoft }]}
          >
            <Text style={[styles.pctText, { color: theme.textPrimary }]}>
              {pct}%
            </Text>
          </View>
        </View>

        <View
          style={[styles.progressTrack, { backgroundColor: theme.surfaceAlt }]}
        >
          <View
            style={[
              styles.progressFill,
              { width: `${pct}%`, backgroundColor: theme.accent },
            ]}
          />
        </View>

        <View style={styles.timerRow}>
          <View style={styles.timerDisplay}>
            <Ionicons name="timer-outline" size={18} color={theme.textPrimary} />
            <Text style={[styles.timerValue, { color: theme.textPrimary }]}>
              {formattedTime}
            </Text>
          </View>
          <View style={styles.timerBtns}>
            <TouchableOpacity
              style={[styles.playBtn, { backgroundColor: theme.accent }]}
              onPress={() => setTimerActive((prev) => !prev)}
            >
              <Ionicons
                name={timerActive ? 'pause' : 'play'}
                size={15}
                color={theme.onAccent}
              />
              <Text style={[styles.playText, { color: theme.onAccent }]}>
                {timerActive ? 'Pause' : 'Start Timer'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.resetBtn, { backgroundColor: theme.contrastBg }]}
              onPress={() => {
                setTimerActive(false);
                setSeconds(0);
              }}
            >
              <Ionicons name="refresh" size={16} color={theme.onContrast} />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <View style={styles.filterRow}>
        {CATEGORIES.map((cat) => {
          const active = cat === category;
          return (
            <TouchableOpacity
              key={cat}
              style={[
                styles.filterChip,
                {
                  backgroundColor: active ? theme.contrastBg : theme.surface,
                  borderColor: active ? theme.contrastBg : theme.border,
                },
              ]}
              onPress={() => setCategory(cat)}
            >
              <Text
                style={[
                  styles.filterText,
                  { color: active ? theme.onContrast : theme.textSecondary },
                ]}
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
            style={[
              styles.exCard,
              {
                backgroundColor: theme.surface,
                borderColor: item.completed ? theme.accent : theme.border,
              },
            ]}
            onPress={() => toggleExerciseCompleted(item.id)}
            activeOpacity={0.82}
          >
            <View
              style={[
                styles.checkCircle,
                { borderColor: theme.borderLight },
                item.completed && {
                  backgroundColor: theme.accent,
                  borderColor: theme.accent,
                },
              ]}
            >
              {item.completed ? (
                <Ionicons name="checkmark" size={14} color={theme.onAccent} />
              ) : null}
            </View>
            <View style={styles.exBody}>
              <View style={styles.exTop}>
                <Text
                  style={[styles.exCategory, { color: theme.textSecondary }]}
                >
                  {item.category}
                </Text>
                <Text style={[styles.exMeta, { color: theme.textMuted }]}>
                  {item.durationMin}m • {item.calories} kcal
                </Text>
              </View>
              <Text style={[styles.exName, { color: theme.textPrimary }]}>
                {item.name}
              </Text>
              <Text style={[styles.exTarget, { color: theme.textSecondary }]}>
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
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayText: {
    fontSize: 12,
    fontWeight: '700',
  },
  sessionBanner: {
    borderRadius: RADIUS.xl,
    borderWidth: 1,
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
    letterSpacing: 0.7,
  },
  sessionTitle: {
    fontSize: 18,
    fontWeight: '800',
    marginTop: 2,
  },
  pctBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  pctText: {
    fontSize: 12,
    fontWeight: '800',
  },
  progressTrack: {
    height: 7,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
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
    paddingHorizontal: 15,
    paddingVertical: 9,
    borderRadius: RADIUS.pill,
  },
  playText: {
    fontSize: 12,
    fontWeight: '800',
  },
  resetBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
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
    borderWidth: 1,
  },
  filterText: {
    fontSize: 12,
    fontWeight: '700',
  },
  list: { gap: SPACING.sm },
  exCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    borderWidth: 1,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
  },
  checkCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  exBody: { flex: 1 },
  exTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  exCategory: {
    fontSize: 11,
    fontWeight: '700',
  },
  exMeta: { fontSize: 11 },
  exName: {
    fontSize: 15,
    fontWeight: '700',
    marginTop: 2,
  },
  exTarget: {
    fontSize: 12,
    marginTop: 2,
  },
});
