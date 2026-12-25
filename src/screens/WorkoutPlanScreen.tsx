import React, { useEffect, useMemo, useState } from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { CompositeNavigationProp, useNavigation } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { MainTabParamList, RootStackParamList } from '../types/navigation';
import { ExerciseItem, WorkoutCategory } from '../types/health';
import { RADIUS, SPACING } from '../theme/colors';
import { ScreenContainer } from '../components/ScreenContainer';
import { useAppContext } from '../context/AppContext';
import {
  apiLogWorkoutSession,
  makeRequestId,
  todayIsoDate,
} from '../services/backendApi';

type WorkoutNavProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'WorkoutPlan'>,
  NativeStackNavigationProp<RootStackParamList>
>;

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;
const CATEGORIES: ('All' | WorkoutCategory)[] = [
  'All',
  'Strength',
  'HIIT',
  'Cardio',
  'Mobility',
];

export function WorkoutPlanScreen() {
  const navigation = useNavigation<WorkoutNavProp>();
  const {
    theme,
    isDemoSession,
    activePlan,
    exercises,
    toggleExerciseCompleted,
    syncAllFromBackend,
  } = useAppContext();

  const todayIndex = useMemo(() => {
    const jsDay = new Date().getDay();
    return jsDay === 0 ? 6 : jsDay - 1;
  }, []);

  const [selectedDayIdx, setSelectedDayIdx] = useState(todayIndex);
  const [category, setCategory] = useState<'All' | WorkoutCategory>('All');
  const [timerActive, setTimerActive] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [isSavingSession, setIsSavingSession] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);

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

  const selectedPlanDay = useMemo(() => {
    if (!activePlan?.plan_json?.days) return null;
    return (
      activePlan.plan_json.days.find((d) => d.day_index === selectedDayIdx) ||
      null
    );
  }, [activePlan, selectedDayIdx]);

  const dayExercises: ExerciseItem[] = useMemo(() => {
    if (selectedDayIdx === todayIndex || !selectedPlanDay) {
      return exercises;
    }
    return (selectedPlanDay.workout || []).map((w, idx) => ({
      id: `${selectedDayIdx}-${w.exercise_id || idx}`,
      exerciseId: w.exercise_id,
      name: w.name,
      category: 'Strength',
      targetMuscle: 'Planned Exercise',
      setsReps: `${w.sets} sets × ${w.reps} reps`,
      sets: w.sets,
      reps: w.reps,
      restSec: w.rest_sec,
      instructions: w.instructions,
      poseRuleId: w.pose_rule_id ?? null,
      durationMin: 8,
      calories: 65,
      completed: false,
    }));
  }, [exercises, selectedDayIdx, selectedPlanDay, todayIndex]);

  const filtered = useMemo(
    () =>
      category === 'All'
        ? dayExercises
        : dayExercises.filter((e) => e.category === category),
    [category, dayExercises]
  );

  const completedCount = dayExercises.filter((e) => e.completed).length;
  const pct =
    dayExercises.length === 0
      ? 0
      : Math.round((completedCount / dayExercises.length) * 100);

  const handleSaveSession = async () => {
    const completedItems = exercises.filter((e) => e.completed);
    if (completedItems.length === 0) {
      Alert.alert(
        'Select Exercises',
        'Check at least one completed exercise before saving your workout session.'
      );
      return;
    }
    if (isDemoSession) {
      setSavedBanner(true);
      return;
    }
    setIsSavingSession(true);
    setSavedBanner(false);
    try {
      await apiLogWorkoutSession({
        plan_id: activePlan?.id ?? null,
        log_date: todayIsoDate(),
        status:
          completedItems.length === exercises.length ? 'completed' : 'partial',
        request_id: makeRequestId('workout'),
        notes: `Timer ${formattedTime}`,
        sets: completedItems.map((ex, i) => ({
          exercise_id: ex.exerciseId ?? null,
          exercise_name: ex.name,
          set_number: i + 1,
          reps: ex.reps ?? 10,
          duration_sec: seconds > 0 ? Math.round(seconds / completedItems.length) : 60,
          effort: 7,
          skipped: false,
        })),
      });
      setSavedBanner(true);
      await syncAllFromBackend();
    } catch {
      Alert.alert('Save Failed', 'Could not save workout session to backend.');
    } finally {
      setIsSavingSession(false);
    }
  };

  return (
    <ScreenContainer
      title="Workout Plan"
      subtitle="7-day split & live session tracking"
      hasFloatingDock
      showThemeToggle
    >
      <View style={styles.daysRow}>
        {DAYS.map((day, idx) => {
          const active = idx === selectedDayIdx;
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
              onPress={() => setSelectedDayIdx(idx)}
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
          <View style={{ flex: 1 }}>
            <Text style={[styles.sessionEyebrow, { color: theme.textSecondary }]}>
              {DAYS[selectedDayIdx].toUpperCase()} •{' '}
              {selectedPlanDay?.is_rest_day ? 'RECOVERY DAY' : 'TRAINING SESSION'}
            </Text>
            <Text style={[styles.sessionTitle, { color: theme.textPrimary }]}>
              {selectedPlanDay?.is_rest_day
                ? 'Active Recovery & Mobility'
                : activePlan
                  ? 'Personalized Daily Split'
                  : 'Upper Body & Conditioning'}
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

      {selectedDayIdx === todayIndex ? (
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
      ) : null}

      <View style={styles.list}>
        {selectedPlanDay?.is_rest_day && filtered.length === 0 ? (
          <View
            style={[
              styles.restCard,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <Ionicons name="leaf-outline" size={28} color={theme.accent} />
            <Text style={[styles.restTitle, { color: theme.textPrimary }]}>
              Scheduled Rest Day
            </Text>
            <Text style={[styles.restSub, { color: theme.textSecondary }]}>
              Focus on hydration, 7.5h sleep, and light walking to recover for
              your next training day.
            </Text>
          </View>
        ) : (
          filtered.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={[
                styles.exCard,
                {
                  backgroundColor: theme.surface,
                  borderColor: item.completed ? theme.accent : theme.border,
                },
              ]}
              onPress={() => {
                if (selectedDayIdx === todayIndex) {
                  toggleExerciseCompleted(item.id);
                  setSavedBanner(false);
                }
              }}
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
                    {item.restSec ? `Rest ${item.restSec}s` : `${item.durationMin}m`}
                  </Text>
                </View>
                <Text style={[styles.exName, { color: theme.textPrimary }]}>
                  {item.name}
                </Text>
                <Text style={[styles.exTarget, { color: theme.textSecondary }]}>
                  {item.targetMuscle} • {item.setsReps}
                </Text>
                {item.instructions ? (
                  <Text
                    style={[styles.exInstructions, { color: theme.textMuted }]}
                    numberOfLines={2}
                  >
                    {item.instructions}
                  </Text>
                ) : null}
                {item.poseRuleId ? (
                  <TouchableOpacity
                    style={[
                      styles.poseBtn,
                      { backgroundColor: theme.accentSoft },
                    ]}
                    onPress={() => navigation.navigate('PostureChecker')}
                  >
                    <Ionicons
                      name="videocam-outline"
                      size={13}
                      color={theme.textPrimary}
                    />
                    <Text
                      style={[styles.poseBtnText, { color: theme.textPrimary }]}
                    >
                      Check {item.poseRuleId} form with AI
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            </TouchableOpacity>
          ))
        )}
      </View>

      {selectedDayIdx === todayIndex && dayExercises.length > 0 ? (
        <View style={styles.saveWrap}>
          <TouchableOpacity
            style={[
              styles.saveSessionBtn,
              {
                backgroundColor: theme.accent,
                opacity: isSavingSession ? 0.7 : 1,
              },
            ]}
            onPress={handleSaveSession}
            disabled={isSavingSession}
          >
            <Ionicons
              name="checkmark-done-circle"
              size={18}
              color={theme.onAccent}
            />
            <Text style={[styles.saveSessionText, { color: theme.onAccent }]}>
              {isSavingSession ? 'Saving Session...' : 'Save Workout Session'}
            </Text>
          </TouchableOpacity>

          {savedBanner ? (
            <Text style={[styles.savedNote, { color: theme.accent }]}>
              Workout session saved to your progress log!
            </Text>
          ) : null}
        </View>
      ) : null}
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
    gap: SPACING.sm,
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
  restCard: {
    borderWidth: 1,
    borderRadius: RADIUS.xl,
    padding: SPACING.xl,
    alignItems: 'center',
    gap: SPACING.sm,
  },
  restTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  restSub: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
  },
  exCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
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
    marginTop: 2,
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
  exInstructions: {
    fontSize: 11,
    lineHeight: 16,
    marginTop: 5,
  },
  poseBtn: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    marginTop: 8,
  },
  poseBtnText: {
    fontSize: 11,
    fontWeight: '700',
  },
  saveWrap: {
    marginTop: SPACING.lg,
    gap: SPACING.sm,
    alignItems: 'center',
  },
  saveSessionBtn: {
    width: '100%',
    borderRadius: RADIUS.pill,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  saveSessionText: {
    fontSize: 14,
    fontWeight: '800',
  },
  savedNote: {
    fontSize: 12,
    fontWeight: '700',
  },
});
