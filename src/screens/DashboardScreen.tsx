import React, { useCallback, useMemo, useRef } from 'react';
import {
  Animated,
  Easing,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  CompositeNavigationProp,
  useFocusEffect,
  useNavigation,
} from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { MainTabParamList, RootStackParamList } from '../types/navigation';
import { RADIUS, SPACING } from '../theme/colors';
import { ScreenContainer } from '../components/ScreenContainer';
import { MiniBarChart } from '../components/MiniBarChart';
import { MetricCard } from '../components/MetricCard';
import { ThemeToggleButton } from '../components/ThemeToggleButton';
import { useAppContext } from '../context/AppContext';

type DashboardNavProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'Dashboard'>,
  NativeStackNavigationProp<RootStackParamList>
>;

const WEEKLY_ACTIVITY_STEPS = [68, 86, 54, 92, 81, 96, 84] as const;
const WEEK_DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'] as const;

export function DashboardScreen() {
  const navigation = useNavigation<DashboardNavProp>();
  const {
    theme,
    profile,
    stepsToday,
    activeCaloriesBurned,
    waterMl,
    meals,
    exercises,
  } = useAppContext();

  const heroAnim = useRef(new Animated.Value(0)).current;
  const row1Anim = useRef(new Animated.Value(0)).current;
  const row2Anim = useRef(new Animated.Value(0)).current;

  useFocusEffect(
    useCallback(() => {
      heroAnim.setValue(0);
      row1Anim.setValue(0);
      row2Anim.setValue(0);

      Animated.stagger(65, [
        Animated.timing(heroAnim, {
          toValue: 1,
          duration: 320,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(row1Anim, {
          toValue: 1,
          duration: 280,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(row2Anim, {
          toValue: 1,
          duration: 280,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start();
    }, [heroAnim, row1Anim, row2Anim])
  );

  const heroStyle = {
    opacity: heroAnim,
    transform: [
      {
        translateY: heroAnim.interpolate({
          inputRange: [0, 1],
          outputRange: [16, 0],
        }),
      },
      {
        scale: heroAnim.interpolate({
          inputRange: [0, 1],
          outputRange: [0.96, 1],
        }),
      },
    ],
  };

  const makeRowStyle = (anim: Animated.Value) => ({
    opacity: anim,
    transform: [
      {
        translateY: anim.interpolate({
          inputRange: [0, 1],
          outputRange: [14, 0],
        }),
      },
    ],
  });

  const nutritionCalories = useMemo(
    () =>
      meals
        .filter((m) => m.completed)
        .reduce((sum, m) => sum + m.calories, 0),
    [meals]
  );

  const completedWorkouts = useMemo(
    () => exercises.filter((e) => e.completed).length,
    [exercises]
  );

  const stepPct = Math.min(
    100,
    Math.round((stepsToday / Math.max(1, profile.stepGoal)) * 100)
  );

  return (
    <ScreenContainer hasFloatingDock>
      {/* Calm Header */}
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
            <Text style={[styles.greeting, { color: theme.textSecondary }]}>
              Welcome back
            </Text>
            <Text style={[styles.userName, { color: theme.textPrimary }]}>
              {profile.name}
            </Text>
          </View>
        </TouchableOpacity>

        <ThemeToggleButton />
      </View>

      {/* Main Steps & Energy Card with Staggered Entrance */}
      <Animated.View
        style={[
          styles.heroCard,
          { backgroundColor: theme.surface, borderColor: theme.border },
          heroStyle,
        ]}
      >
        <View style={styles.heroTopRow}>
          <View>
            <Text style={[styles.heroEyebrow, { color: theme.textSecondary }]}>
              Today&apos;s Steps
            </Text>
            <Text style={[styles.heroBigNum, { color: theme.textPrimary }]}>
              {stepsToday.toLocaleString()}
            </Text>
            <Text style={[styles.heroDelta, { color: theme.textSecondary }]}>
              {stepPct}% of {profile.stepGoal.toLocaleString()} goal •{' '}
              {activeCaloriesBurned} kcal
            </Text>
          </View>

          <View
            style={[styles.goalBadge, { backgroundColor: theme.accentSoft }]}
          >
            <Text style={[styles.goalBadgeText, { color: theme.textPrimary }]}>
              {profile.goal}
            </Text>
          </View>
        </View>

        <View style={styles.chartWrap}>
          <MiniBarChart
            values={WEEKLY_ACTIVITY_STEPS}
            labels={WEEK_DAYS}
            height={92}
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
              Start Workout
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
      </Animated.View>

      {/* Clean 2x2 Summary Grid (Heart Rate removed) */}
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
          Today&apos;s Summary
        </Text>
        <TouchableOpacity
          onPress={() => navigation.navigate('MenuHub')}
          style={styles.viewAllBtn}
        >
          <Text style={[styles.viewAll, { color: theme.textSecondary }]}>
            All tools
          </Text>
          <Ionicons
            name="chevron-forward"
            size={14}
            color={theme.textSecondary}
          />
        </TouchableOpacity>
      </View>

      <Animated.View style={[styles.gridRow, makeRowStyle(row1Anim)]}>
        <MetricCard
          title="Workouts"
          value={`${completedWorkouts}/${exercises.length}`}
          unit="done"
          icon="barbell-outline"
          onPress={() => navigation.navigate('WorkoutPlan')}
        />
        <MetricCard
          title="Calories"
          value={nutritionCalories.toLocaleString()}
          unit="kcal"
          icon="nutrition-outline"
          onPress={() => navigation.navigate('DietPlan')}
        />
      </Animated.View>

      <Animated.View style={[styles.gridRow, makeRowStyle(row2Anim)]}>
        <MetricCard
          title="Water"
          value={(waterMl / 1000).toFixed(1)}
          unit="L"
          icon="water-outline"
          onPress={() => navigation.navigate('WaterSleep')}
        />
        <MetricCard
          title="Posture"
          value="87"
          unit="/100"
          icon="body-outline"
          featured
          onPress={() => navigation.navigate('PostureChecker')}
        />
      </Animated.View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.xl,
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
  greeting: {
    fontSize: 12,
    fontWeight: '500',
  },
  userName: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  heroCard: {
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    padding: SPACING.xl,
    marginBottom: SPACING.xl,
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: SPACING.sm,
  },
  heroEyebrow: {
    fontSize: 12,
    fontWeight: '600',
  },
  heroBigNum: {
    fontSize: 34,
    fontWeight: '800',
    letterSpacing: -1,
    marginTop: 2,
  },
  heroDelta: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 3,
  },
  goalBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  goalBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  chartWrap: {
    marginVertical: SPACING.lg,
  },
  dualBtnRow: {
    flexDirection: 'row',
    gap: SPACING.md,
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
    fontSize: 13,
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
    fontSize: 13,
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
  viewAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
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
});
