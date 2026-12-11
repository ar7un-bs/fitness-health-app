import React, { useMemo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { CompositeNavigationProp, useNavigation } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { MainTabParamList, RootStackParamList } from '../types/navigation';
import { COLORS, RADIUS, SPACING } from '../theme/colors';
import { ScreenContainer } from '../components/ScreenContainer';
import { RingProgress } from '../components/RingProgress';
import { MetricCard } from '../components/MetricCard';
import { useAppContext } from '../context/AppContext';

type DashboardNavProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'Dashboard'>,
  NativeStackNavigationProp<RootStackParamList>
>;

export function DashboardScreen() {
  const navigation = useNavigation<DashboardNavProp>();
  const {
    profile,
    stepsToday,
    activeCaloriesBurned,
    waterMl,
    meals,
    exercises,
    signOut,
  } = useAppContext();

  const stepProgress = Math.min(1, stepsToday / profile.stepGoal);

  const nutritionTotals = useMemo(() => {
    const completedMeals = meals.filter((m) => m.completed);
    return {
      calories: completedMeals.reduce((sum, m) => sum + m.calories, 0),
      protein: completedMeals.reduce((sum, m) => sum + m.proteinG, 0),
    };
  }, [meals]);

  const completedExercises = exercises.filter((e) => e.completed).length;

  return (
    <ScreenContainer>
      <View style={styles.topHeader}>
        <View>
          <Text style={styles.greeting}>Good Evening,</Text>
          <Text style={styles.userName}>{profile.name}</Text>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity
            style={styles.iconPill}
            onPress={() => navigation.navigate('ProfileSetup', { isEditing: true })}
            accessibilityLabel="Edit profile"
          >
            <Ionicons name="person-outline" size={18} color={COLORS.textPrimary} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.iconPill}
            onPress={() => {
              signOut();
              navigation.replace('Auth', { initialMode: 'login' });
            }}
            accessibilityLabel="Account login"
          >
            <Ionicons name="log-out-outline" size={18} color={COLORS.coral} />
          </TouchableOpacity>
        </View>
      </View>

      <LinearGradient
        colors={['#172030', '#121824']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.heroCard}
      >
        <View style={styles.heroTopRow}>
          <View style={styles.streakPill}>
            <Ionicons name="flame" size={14} color={COLORS.lime} />
            <Text style={styles.streakText}>12 Day Streak</Text>
          </View>
          <Text style={styles.goalTag}>{profile.goal}</Text>
        </View>

        <View style={styles.heroBody}>
          <RingProgress
            size={134}
            strokeWidth={11}
            progress={stepProgress}
            color={COLORS.lime}
          >
            <Text style={styles.ringValue}>
              {Math.round(stepProgress * 100)}%
            </Text>
            <Text style={styles.ringSub}>Step Goal</Text>
          </RingProgress>

          <View style={styles.heroStats}>
            <Text style={styles.stepsCount}>
              {stepsToday.toLocaleString()}
              <Text style={styles.stepsGoal}>
                {' '}
                / {profile.stepGoal.toLocaleString()}
              </Text>
            </Text>
            <Text style={styles.stepsCaption}>Daily Steps Tracked</Text>

            <View style={styles.heroMiniRow}>
              <View style={styles.heroMiniStat}>
                <Text style={styles.miniVal}>{activeCaloriesBurned}</Text>
                <Text style={styles.miniLabel}>kcal burned</Text>
              </View>
              <View style={styles.heroDivider} />
              <View style={styles.heroMiniStat}>
                <Text style={styles.miniVal}>6.1 km</Text>
                <Text style={styles.miniLabel}>distance</Text>
              </View>
            </View>
          </View>
        </View>
      </LinearGradient>

      <Text style={styles.sectionTitle}>Live Health Overview</Text>
      <View style={styles.gridRow}>
        <MetricCard
          title="Heart Rate"
          value="72"
          unit="bpm"
          subtitle="Resting 61 bpm • HRV 62ms"
          icon="heart"
          accentColor={COLORS.coral}
          glowColor={COLORS.coralGlow}
          badgeText="Normal"
          onPress={() => navigation.navigate('HealthMetrics')}
        />
        <MetricCard
          title="Nutrition"
          value={`${nutritionTotals.calories}`}
          unit={`/ ${profile.calorieGoal}`}
          subtitle={`${nutritionTotals.protein}g / ${profile.proteinGoalG}g protein`}
          icon="nutrition"
          accentColor={COLORS.emerald}
          glowColor={COLORS.emeraldGlow}
          badgeText="Diet"
          onPress={() => navigation.navigate('DietPlan')}
        />
      </View>

      <View style={styles.gridRow}>
        <MetricCard
          title="Hydration & Sleep"
          value={`${(waterMl / 1000).toFixed(2)}`}
          unit="L"
          subtitle="Sleep: 7h 42m • Score 88"
          icon="water"
          accentColor={COLORS.cyan}
          glowColor={COLORS.cyanGlow}
          badgeText={`${Math.round((waterMl / profile.waterGoalMl) * 100)}%`}
          onPress={() => navigation.navigate('WaterSleep')}
        />
        <MetricCard
          title="Workout Plan"
          value={`${completedExercises}/${exercises.length}`}
          unit="done"
          subtitle="Upper + Conditioning"
          icon="barbell"
          accentColor={COLORS.amber}
          glowColor={COLORS.amberGlow}
          badgeText="Active"
          onPress={() => navigation.navigate('WorkoutPlan')}
        />
      </View>

      <Text style={styles.sectionTitle}>AI Monitors & Quick Tools</Text>
      <View style={styles.toolsGrid}>
        <QuickToolTile
          title="Food Scanner"
          subtitle="Scan meals & macros"
          icon="scan-outline"
          color={COLORS.lime}
          glow={COLORS.limeGlow}
          onPress={() => navigation.navigate('FoodScanner')}
        />
        <QuickToolTile
          title="Posture Checker"
          subtitle="Spine & neck alignment"
          icon="body-outline"
          color={COLORS.violet}
          glow={COLORS.violetGlow}
          onPress={() => navigation.navigate('PostureChecker')}
        />
        <QuickToolTile
          title="Health Metrics"
          subtitle="SpO2, BP, HRV & BMI"
          icon="pulse-outline"
          color={COLORS.coral}
          glow={COLORS.coralGlow}
          onPress={() => navigation.navigate('HealthMetrics')}
        />
        <QuickToolTile
          title="Water & Sleep"
          subtitle="Hydration & sleep stages"
          icon="moon-outline"
          color={COLORS.cyan}
          glow={COLORS.cyanGlow}
          onPress={() => navigation.navigate('WaterSleep')}
        />
      </View>
    </ScreenContainer>
  );
}

function QuickToolTile({
  title,
  subtitle,
  icon,
  color,
  glow,
  onPress,
}: {
  title: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  glow: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      style={styles.toolTile}
      onPress={onPress}
      activeOpacity={0.82}
    >
      <View style={[styles.toolIcon, { backgroundColor: glow }]}>
        <Ionicons name={icon} size={20} color={color} />
      </View>
      <View style={styles.toolText}>
        <Text style={styles.toolTitle}>{title}</Text>
        <Text style={styles.toolSubtitle}>{subtitle}</Text>
      </View>
      <Ionicons name="chevron-forward" size={16} color={COLORS.textMuted} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.lg,
  },
  greeting: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  userName: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.textPrimary,
    letterSpacing: -0.4,
  },
  headerActions: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  iconPill: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCard: {
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    padding: SPACING.xl,
    marginBottom: SPACING.xl,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.lg,
  },
  streakPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.limeGlow,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  streakText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.lime,
  },
  goalTag: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  heroBody: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xl,
  },
  ringValue: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  ringSub: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  heroStats: {
    flex: 1,
  },
  stepsCount: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  stepsGoal: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  stepsCaption: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
    marginBottom: SPACING.md,
  },
  heroMiniRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.bgElevated,
    borderRadius: RADIUS.md,
    padding: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  heroMiniStat: {
    flex: 1,
    alignItems: 'center',
  },
  heroDivider: {
    width: 1,
    height: 24,
    backgroundColor: COLORS.border,
  },
  miniVal: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.lime,
  },
  miniLabel: {
    fontSize: 10,
    color: COLORS.textMuted,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: SPACING.md,
  },
  gridRow: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginBottom: SPACING.md,
  },
  toolsGrid: {
    gap: SPACING.sm,
    marginTop: 2,
  },
  toolTile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
  },
  toolIcon: {
    width: 42,
    height: 42,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toolText: {
    flex: 1,
  },
  toolTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  toolSubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
});
