import React, { useMemo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { CompositeNavigationProp, useNavigation } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { MainTabParamList, RootStackParamList } from '../types/navigation';
import { RADIUS, SPACING } from '../theme/colors';
import { ScreenContainer } from '../components/ScreenContainer';
import { MiniBarChart } from '../components/MiniBarChart';
import { MetricCard } from '../components/MetricCard';
import { useAppContext } from '../context/AppContext';

type DashboardNavProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'Dashboard'>,
  NativeStackNavigationProp<RootStackParamList>
>;

const WEEKLY_ACTIVITY_STEPS = [68, 86, 54, 92, 81, 96, 84] as const;
const WEEKLY_GOAL_PACE = [52, 74, 48, 84, 76, 88, 79] as const;
const WEEK_DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'] as const;

export function DashboardScreen() {
  const navigation = useNavigation<DashboardNavProp>();
  const {
    theme,
    themeMode,
    toggleTheme,
    profile,
    stepsToday,
    activeCaloriesBurned,
    waterMl,
    meals,
    exercises,
    signOut,
  } = useAppContext();

  const nutritionTotals = useMemo(() => {
    const completedMeals = meals.filter((m) => m.completed);
    return {
      calories: completedMeals.reduce((sum, m) => sum + m.calories, 0),
      protein: completedMeals.reduce((sum, m) => sum + m.proteinG, 0),
    };
  }, [meals]);

  const completedExercises = exercises.filter((e) => e.completed).length;

  return (
    <ScreenContainer hasFloatingDock>
      {/* Top Bar matching reference screen */}
      <View style={styles.topHeader}>
        <TouchableOpacity
          style={styles.profileRow}
          onPress={() => navigation.navigate('ProfileSetup', { isEditing: true })}
          activeOpacity={0.82}
        >
          <View
            style={[
              styles.avatarCircle,
              { backgroundColor: theme.contrastBg },
            ]}
          >
            <Text style={[styles.avatarInitial, { color: theme.onContrast }]}>
              {profile.name.slice(0, 1).toUpperCase()}
            </Text>
          </View>
          <View>
            <Text style={[styles.userName, { color: theme.textPrimary }]}>
              {profile.name}
            </Text>
            <Text style={[styles.userGoal, { color: theme.textSecondary }]}>
              {profile.goal} • 12d streak
            </Text>
          </View>
        </TouchableOpacity>

        <View style={styles.headerActions}>
          <TouchableOpacity
            style={[styles.circleAction, { backgroundColor: theme.contrastBg }]}
            onPress={toggleTheme}
            accessibilityLabel="Toggle dark or light mode"
          >
            <Ionicons
              name={themeMode === 'dark' ? 'sunny-outline' : 'moon-outline'}
              size={18}
              color={theme.onContrast}
            />
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.circleAction,
              {
                backgroundColor: theme.surface,
                borderWidth: 1,
                borderColor: theme.border,
              },
            ]}
            onPress={() => {
              signOut();
              navigation.replace('Auth', { initialMode: 'login' });
            }}
            accessibilityLabel="Account switch"
          >
            <Ionicons name="log-out-outline" size={18} color={theme.textPrimary} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Hero Summary Card (Reference Screen 1 style) */}
      <View
        style={[
          styles.heroCard,
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}
      >
        <View style={styles.heroTopRow}>
          <View>
            <Text style={[styles.heroEyebrow, { color: theme.textSecondary }]}>
              Daily Steps & Energy
            </Text>
            <Text style={[styles.heroBigNum, { color: theme.textPrimary }]}>
              {stepsToday.toLocaleString()}
            </Text>
            <Text style={[styles.heroDelta, { color: theme.textSecondary }]}>
              ↑ 8.4% ({activeCaloriesBurned} kcal) vs last week
            </Text>
          </View>

          <TouchableOpacity
            onPress={() => navigation.navigate('HealthMetrics')}
            style={[styles.pulseCircle, { backgroundColor: theme.contrastBg }]}
          >
            <Ionicons name="pulse" size={18} color={theme.onContrast} />
          </TouchableOpacity>
        </View>

        <View style={styles.chartWrap}>
          <MiniBarChart
            values={WEEKLY_ACTIVITY_STEPS}
            secondaryValues={WEEKLY_GOAL_PACE}
            labels={WEEK_DAYS}
            height={104}
            highlightIndex={6}
          />
        </View>

        <View style={styles.dualBtnRow}>
          <TouchableOpacity
            style={[styles.ctaPrimary, { backgroundColor: theme.accent }]}
            onPress={() => navigation.navigate('WorkoutPlan')}
            activeOpacity={0.86}
          >
            <Ionicons name="barbell-outline" size={16} color={theme.onAccent} />
            <Text style={[styles.ctaPrimaryText, { color: theme.onAccent }]}>
              Workout
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.ctaSecondary, { backgroundColor: theme.contrastBg }]}
            onPress={() => navigation.navigate('FoodScanner')}
            activeOpacity={0.86}
          >
            <Ionicons name="scan-outline" size={16} color={theme.onContrast} />
            <Text style={[styles.ctaSecondaryText, { color: theme.onContrast }]}>
              Scan Food
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* 2x2 Metrics Grid (3 neutral + 1 featured chartreuse card) */}
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
          Monitors
        </Text>
        <TouchableOpacity onPress={() => navigation.navigate('HealthMetrics')}>
          <Text style={[styles.viewAll, { color: theme.textSecondary }]}>
            View all
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.gridRow}>
        <MetricCard
          title="Heart Rate"
          subtitle="Resting 61 bpm"
          value="72"
          unit="bpm"
          delta="HRV 62 ms"
          icon="heart-outline"
          sparkPoints={[64, 68, 72, 78, 70, 72]}
          onPress={() => navigation.navigate('HealthMetrics')}
        />
        <MetricCard
          title="Nutrition"
          subtitle={`${nutritionTotals.protein}g protein`}
          value={`${nutritionTotals.calories}`}
          unit="kcal"
          delta={`Goal ${profile.calorieGoal}`}
          icon="nutrition-outline"
          sparkPoints={[420, 640, 880, 1080, 1300]}
          onPress={() => navigation.navigate('DietPlan')}
        />
      </View>

      <View style={styles.gridRow}>
        <MetricCard
          title="Hydration"
          subtitle="Sleep 7h 42m"
          value={`${(waterMl / 1000).toFixed(2)}`}
          unit="L"
          delta={`${Math.round((waterMl / profile.waterGoalMl) * 100)}% daily`}
          icon="water-outline"
          sparkPoints={[500, 1000, 1500, 1750, 2000]}
          onPress={() => navigation.navigate('WaterSleep')}
        />
        <MetricCard
          title="Posture"
          subtitle="Standing Check"
          value="87"
          unit="/100"
          delta={`${completedExercises}/${exercises.length} drills`}
          icon="body-outline"
          featured
          sparkPoints={[74, 79, 82, 85, 87]}
          onPress={() => navigation.navigate('PostureChecker')}
        />
      </View>

      {/* Restrained Quick Access Rows */}
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
          Smart Tools
        </Text>
      </View>

      <View
        style={[
          styles.toolsContainer,
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}
      >
        {[
          {
            title: 'AI Food Scanner',
            sub: 'Barcode & meal macro detection',
            icon: 'scan-outline' as const,
            route: 'FoodScanner' as const,
          },
          {
            title: 'Posture Checker',
            sub: 'Neck, shoulder & spine telemetry',
            icon: 'body-outline' as const,
            route: 'PostureChecker' as const,
          },
          {
            title: 'Health Metrics',
            sub: 'SpO2, blood pressure, HRV & BMI',
            icon: 'pulse-outline' as const,
            route: 'HealthMetrics' as const,
          },
          {
            title: 'Water & Sleep',
            sub: 'Hydration log & sleep stages',
            icon: 'moon-outline' as const,
            route: 'WaterSleep' as const,
          },
        ].map((item, idx, arr) => (
          <TouchableOpacity
            key={item.route}
            style={[
              styles.toolRow,
              idx < arr.length - 1 && {
                borderBottomWidth: 1,
                borderBottomColor: theme.border,
              },
            ]}
            onPress={() => navigation.navigate(item.route)}
            activeOpacity={0.78}
          >
            <View
              style={[
                styles.toolIconCircle,
                { backgroundColor: theme.surfaceAlt },
              ]}
            >
              <Ionicons name={item.icon} size={18} color={theme.textPrimary} />
            </View>
            <View style={styles.toolText}>
              <Text style={[styles.toolTitle, { color: theme.textPrimary }]}>
                {item.title}
              </Text>
              <Text style={[styles.toolSub, { color: theme.textSecondary }]}>
                {item.sub}
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={16}
              color={theme.textMuted}
            />
          </TouchableOpacity>
        ))}
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.lg,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  avatarCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    fontSize: 16,
    fontWeight: '800',
  },
  userName: {
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  userGoal: {
    fontSize: 12,
    marginTop: 1,
  },
  headerActions: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  circleAction: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCard: {
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    padding: SPACING.lg + 2,
    marginBottom: SPACING.xl,
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  heroEyebrow: {
    fontSize: 12,
    fontWeight: '600',
  },
  heroBigNum: {
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: -1,
    marginTop: 2,
  },
  heroDelta: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  pulseCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chartWrap: {
    marginVertical: SPACING.md,
  },
  dualBtnRow: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginTop: SPACING.xs,
  },
  ctaPrimary: {
    flex: 1,
    borderRadius: RADIUS.pill,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  ctaPrimaryText: {
    fontSize: 14,
    fontWeight: '800',
  },
  ctaSecondary: {
    flex: 1,
    borderRadius: RADIUS.pill,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  ctaSecondaryText: {
    fontSize: 14,
    fontWeight: '700',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  viewAll: {
    fontSize: 12,
    fontWeight: '600',
  },
  gridRow: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginBottom: SPACING.md,
  },
  toolsContainer: {
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    overflow: 'hidden',
  },
  toolRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md + 2,
    gap: SPACING.md,
  },
  toolIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toolText: { flex: 1 },
  toolTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  toolSub: {
    fontSize: 12,
    marginTop: 1,
  },
});
