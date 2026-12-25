import React, { useEffect, useMemo, useState } from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { RADIUS, SPACING } from '../theme/colors';
import { ScreenContainer } from '../components/ScreenContainer';
import { SegmentedControl } from '../components/SegmentedControl';
import { MiniBarChart } from '../components/MiniBarChart';
import { PROGRESS_DATA } from '../data/mockData';
import { BackendProgressDay, BackendWeeklyReview } from '../types/health';
import { useAppContext } from '../context/AppContext';
import {
  ApiError,
  apiDecideWeeklyReview,
  apiFetchProgressSummary,
  apiGenerateWeeklyReview,
} from '../services/backendApi';

type RangeLabel = '7D' | '14D' | '30D';
const RANGE_DAYS: Record<RangeLabel, number> = { '7D': 7, '14D': 14, '30D': 30 };

export function ProgressTrackingScreen() {
  const {
    theme,
    isDemoSession,
    progressSeries,
    syncAllFromBackend,
    profile,
  } = useAppContext();

  const [range, setRange] = useState<RangeLabel>('7D');
  const [series, setSeries] = useState<BackendProgressDay[]>(progressSeries);
  const [review, setReview] = useState<BackendWeeklyReview | null>(null);
  const [loadingReview, setLoadingReview] = useState(false);

  useEffect(() => {
    setSeries(progressSeries);
  }, [progressSeries]);

  useEffect(() => {
    if (isDemoSession) return;
    let active = true;
    (async () => {
      try {
        const res = await apiFetchProgressSummary(RANGE_DAYS[range]);
        if (active) setSeries(res.series || []);
      } catch {
        // keep cached series
      }
    })();
    return () => {
      active = false;
    };
  }, [range, isDemoSession]);

  const stats = useMemo(() => {
    if (isDemoSession || series.length === 0) {
      const demo = PROGRESS_DATA.Weekly;
      return {
        avgCalories: 2180,
        workoutsDone: 4,
        loggedDays: 6,
        values: demo.calories,
        labels: demo.labels,
      };
    }

    const recent = series.slice(-7);
    const calDays = series.filter((d) => (d.calories ?? 0) > 0);
    const avgCalories =
      calDays.length > 0
        ? Math.round(
            calDays.reduce((s, d) => s + (d.calories ?? 0), 0) / calDays.length
          )
        : 0;
    const workoutsDone = series.reduce(
      (s, d) => s + (d.workouts_completed || 0),
      0
    );
    const loggedDays = series.filter(
      (d) =>
        d.calories !== null ||
        d.water_ml !== null ||
        d.sleep_hours !== null ||
        d.workouts_completed > 0
    ).length;

    return {
      avgCalories,
      workoutsDone,
      loggedDays,
      values: recent.map((d) => Math.round(d.calories ?? 0)),
      labels: recent.map((d) => d.date.slice(5)),
    };
  }, [isDemoSession, series]);

  const handleGenerateReview = async () => {
    if (isDemoSession) {
      Alert.alert(
        'Demo Mode',
        'Sign in with a real account to generate backend weekly progress reviews.'
      );
      return;
    }
    setLoadingReview(true);
    try {
      const res = await apiGenerateWeeklyReview();
      setReview(res);
    } catch (err) {
      Alert.alert(
        'Review Unavailable',
        err instanceof ApiError ? err.message : 'Could not generate review.'
      );
    } finally {
      setLoadingReview(false);
    }
  };

  const handleReviewDecision = async (decision: 'accepted' | 'rejected') => {
    if (!review) return;
    setLoadingReview(true);
    try {
      const updated = await apiDecideWeeklyReview(review.id, decision);
      setReview(updated);
      if (decision === 'accepted') {
        await syncAllFromBackend();
      }
    } catch {
      Alert.alert('Update Failed', 'Could not submit review decision.');
    } finally {
      setLoadingReview(false);
    }
  };

  return (
    <ScreenContainer
      title="Progress Tracking"
      subtitle="Logged intake, workouts & weekly reviews"
      hasFloatingDock
      showThemeToggle
    >
      <View style={styles.periodWrap}>
        <SegmentedControl
          options={['7D', '14D', '30D'] as const}
          value={range}
          onChange={setRange}
        />
      </View>

      <View style={styles.kpiRow}>
        <View
          style={[
            styles.kpiCard,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.kpiLabel, { color: theme.textSecondary }]}>
            Avg Intake
          </Text>
          <Text style={[styles.kpiVal, { color: theme.textPrimary }]}>
            {stats.avgCalories}
          </Text>
          <Text style={[styles.kpiSub, { color: theme.textMuted }]}>
            kcal / day
          </Text>
        </View>
        <View
          style={[
            styles.kpiCard,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.kpiLabel, { color: theme.textSecondary }]}>
            Workouts
          </Text>
          <Text style={[styles.kpiVal, { color: theme.textPrimary }]}>
            {stats.workoutsDone}
          </Text>
          <Text style={[styles.kpiSub, { color: theme.textMuted }]}>
            completed
          </Text>
        </View>
        <LinearGradient
          colors={[theme.accent, theme.accentDeep]}
          style={styles.kpiCard}
        >
          <Text style={[styles.kpiLabel, { color: 'rgba(18,21,16,0.72)' }]}>
            Active Days
          </Text>
          <Text style={[styles.kpiVal, { color: theme.onAccent }]}>
            {stats.loggedDays}d
          </Text>
          <Text style={[styles.kpiSub, { color: 'rgba(18,21,16,0.72)' }]}>
            {profile.weightKg} kg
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
            Daily Calorie Volume ({range})
          </Text>
          <Text style={[styles.chartHint, { color: theme.textMuted }]}>
            Last 7 days
          </Text>
        </View>
        <MiniBarChart
          values={stats.values}
          labels={stats.labels}
          highlightIndex={(stats.values as readonly number[]).indexOf(
            Math.max(...stats.values, 0)
          )}
        />
      </View>

      {/* Weekly Review Card */}
      <View
        style={[
          styles.reviewCard,
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}
      >
        <View style={styles.reviewHeader}>
          <View style={styles.reviewTitleRow}>
            <Ionicons name="analytics-outline" size={18} color={theme.accent} />
            <Text style={[styles.reviewTitle, { color: theme.textPrimary }]}>
              Weekly Plan Review
            </Text>
          </View>
          <TouchableOpacity
            style={[styles.genBtn, { backgroundColor: theme.contrastBg }]}
            onPress={handleGenerateReview}
            disabled={loadingReview}
          >
            <Text style={[styles.genBtnText, { color: theme.onContrast }]}>
              {loadingReview ? 'Checking...' : 'Evaluate'}
            </Text>
          </TouchableOpacity>
        </View>

        {review ? (
          <View style={styles.reviewBody}>
            <Text style={[styles.reviewStatus, { color: theme.accent }]}>
              Status: {review.decision.replace('_', ' ').toUpperCase()}
            </Text>
            <Text style={[styles.reviewText, { color: theme.textSecondary }]}>
              {review.explanation}
            </Text>
            <Text style={[styles.reviewMeta, { color: theme.textMuted }]}>
              Logged days: {review.coverage_json?.logged_days ?? 0} • Meals:{' '}
              {review.coverage_json?.meals_logged ?? 0} • Workouts:{' '}
              {review.coverage_json?.workouts_completed ?? 0}
            </Text>
            {review.decision === 'pending' && review.proposed_plan_id ? (
              <View style={styles.decisionRow}>
                <TouchableOpacity
                  style={[styles.acceptBtn, { backgroundColor: theme.accent }]}
                  onPress={() => handleReviewDecision('accepted')}
                >
                  <Text
                    style={[styles.acceptText, { color: theme.onAccent }]}
                  >
                    Accept Next Plan
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.rejectBtn,
                    { backgroundColor: theme.surfaceAlt },
                  ]}
                  onPress={() => handleReviewDecision('rejected')}
                >
                  <Text
                    style={[styles.rejectText, { color: theme.textPrimary }]}
                  >
                    Keep Current
                  </Text>
                </TouchableOpacity>
              </View>
            ) : null}
          </View>
        ) : (
          <Text style={[styles.reviewText, { color: theme.textSecondary }]}>
            Log meals, hydration, and workouts across the week, then tap
            Evaluate to generate your next adaptive plan.
          </Text>
        )}
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  periodWrap: {
    marginBottom: SPACING.lg,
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
  reviewCard: {
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    padding: SPACING.lg,
    gap: SPACING.md,
  },
  reviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  reviewTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  reviewTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  genBtn: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
  },
  genBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  reviewBody: {
    gap: 6,
  },
  reviewStatus: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  reviewText: {
    fontSize: 12,
    lineHeight: 18,
  },
  reviewMeta: {
    fontSize: 11,
    marginTop: 2,
  },
  decisionRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.sm,
  },
  acceptBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
  },
  acceptText: {
    fontSize: 12,
    fontWeight: '800',
  },
  rejectBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
  },
  rejectText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
