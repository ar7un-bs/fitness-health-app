import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Animated, Easing, useColorScheme } from 'react-native';
import {
  DEFAULT_USER_PROFILE,
  INITIAL_EXERCISES,
  INITIAL_MEALS,
} from '../data/mockData';
import {
  DARK_THEME,
  LIGHT_THEME,
  ThemeMode,
  ThemePalette,
} from '../theme/colors';
import {
  ActivityLevel,
  BackendFoodItem,
  BackendMetricsSummary,
  BackendPlan,
  BackendProgressDay,
  DietPreference,
  ExerciseItem,
  FitnessGoal,
  MealCategory,
  MealItem,
  ScannedFoodPreset,
  UserProfile,
  WorkoutCategory,
  WorkoutLevel,
} from '../types/health';
import {
  apiDeleteHabit,
  apiDeleteMeal,
  apiFetchActivePlan,
  apiFetchExercises,
  apiFetchHabits,
  apiFetchMeals,
  apiFetchMetrics,
  apiFetchProfile,
  apiFetchProgressSummary,
  apiFetchWorkoutSessions,
  apiLogHabit,
  apiLogMeal,
  apiLogin,
  apiLogout,
  apiRegister,
  apiSearchFoods,
  clearStoredToken,
  makeRequestId,
  todayIsoDate,
  type AuthResponse,
} from '../services/backendApi';

interface AppContextValue {
  themeMode: ThemeMode;
  theme: ThemePalette;
  themeAnim: Animated.Value;
  toggleTheme: () => void;
  setThemeMode: (mode: ThemeMode) => void;
  isAuthenticated: boolean;
  isDemoSession: boolean;
  isSyncing: boolean;
  profile: UserProfile;
  metricsSummary: BackendMetricsSummary | null;
  activePlan: BackendPlan | null;
  curatedFoods: BackendFoodItem[];
  progressSeries: BackendProgressDay[];
  stepsToday: number;
  activeCaloriesBurned: number;
  waterMl: number;
  waterLog: { id: string; amountMl: number; time: string }[];
  sleepHours: number;
  meals: MealItem[];
  exercises: ExerciseItem[];
  authenticate: (
    email: string,
    password: string,
    mode: 'login' | 'register',
    fullName?: string
  ) => Promise<AuthResponse>;
  startDemo: () => Promise<void>;
  signOut: () => void;
  syncAllFromBackend: () => Promise<void>;
  updateProfile: (updates: Partial<UserProfile>) => void;
  addWater: (deltaMl: number) => Promise<void>;
  logSleep: (hours: number) => Promise<void>;
  toggleMealCompleted: (id: string) => void;
  deleteMealEntry: (id: string) => Promise<void>;
  addCustomMeal: (meal: {
    foodId?: string | null;
    name: string;
    category: MealCategory;
    amountG?: number;
    calories: number;
    proteinG: number;
    carbsG: number;
    fatG: number;
    source?: 'curated' | 'user-provided' | 'ai-confirmed';
  }) => Promise<void>;
  addScannedFood: (
    preset: ScannedFoodPreset,
    category?: MealCategory
  ) => Promise<void>;
  toggleExerciseCompleted: (id: string) => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

function formatTime(isoOrDate?: string): string {
  const dt = isoOrDate ? new Date(isoOrDate) : new Date();
  if (Number.isNaN(dt.getTime())) {
    return new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
  }
  return dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function mapCategory(raw: string): MealCategory {
  const lower = raw.toLowerCase();
  if (lower === 'breakfast') return 'Breakfast';
  if (lower === 'lunch') return 'Lunch';
  if (lower === 'dinner') return 'Dinner';
  return 'Snack';
}

function mapExerciseCategory(muscleGroup?: string | null): WorkoutCategory {
  const mg = (muscleGroup || '').toLowerCase();
  if (mg.includes('core')) return 'Mobility';
  if (mg.includes('legs') || mg.includes('glutes')) return 'Strength';
  if (mg.includes('chest') || mg.includes('back')) return 'Strength';
  return 'Strength';
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const initialMode: ThemeMode = systemScheme === 'light' ? 'light' : 'dark';
  const [themeMode, setThemeModeState] = useState<ThemeMode>(initialMode);
  const themeAnim = useRef(
    new Animated.Value(initialMode === 'dark' ? 1 : 0)
  ).current;

  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isDemoSession, setIsDemoSession] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [profile, setProfile] = useState<UserProfile>({
    ...DEFAULT_USER_PROFILE,
    dietPreference: 'any',
    workoutLevel: 'beginner',
    equipment: [],
    restrictions: [],
    carbsGoalG: 240,
    fatGoalG: 75,
    sleepGoalHours: 7.5,
  });
  const [metricsSummary, setMetricsSummary] =
    useState<BackendMetricsSummary | null>(null);
  const [activePlan, setActivePlan] = useState<BackendPlan | null>(null);
  const [curatedFoods, setCuratedFoods] = useState<BackendFoodItem[]>([]);
  const [progressSeries, setProgressSeries] = useState<BackendProgressDay[]>(
    []
  );

  const [stepsToday] = useState(8420);
  const [waterMl, setWaterMl] = useState(2000);
  const [waterLog, setWaterLog] = useState([
    { id: 'w1', amountMl: 500, time: '07:40 AM' },
    { id: 'w2', amountMl: 500, time: '11:15 AM' },
    { id: 'w3', amountMl: 500, time: '02:30 PM' },
    { id: 'w4', amountMl: 500, time: '05:20 PM' },
  ]);
  const [sleepHours, setSleepHours] = useState(7.7);
  const [meals, setMeals] = useState<MealItem[]>(INITIAL_MEALS);
  const [exercises, setExercises] = useState<ExerciseItem[]>(INITIAL_EXERCISES);

  const theme = themeMode === 'dark' ? DARK_THEME : LIGHT_THEME;

  const setThemeMode = useCallback(
    (nextMode: ThemeMode) => {
      if (nextMode === themeMode) return;
      setThemeModeState(nextMode);
      Animated.timing(themeAnim, {
        toValue: nextMode === 'dark' ? 1 : 0,
        duration: 360,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: true,
      }).start();
    },
    [themeAnim, themeMode]
  );

  const toggleTheme = useCallback(() => {
    setThemeMode(themeMode === 'dark' ? 'light' : 'dark');
  }, [setThemeMode, themeMode]);

  const activeCaloriesBurned = useMemo(() => {
    const workoutCalories = exercises
      .filter((item) => item.completed)
      .reduce((sum, item) => sum + item.calories, 0);
    return 285 + workoutCalories;
  }, [exercises]);

  const syncAllFromBackend = useCallback(async () => {
    setIsSyncing(true);
    const today = todayIsoDate();
    try {
      const [
        meRes,
        metricsRes,
        planRes,
        mealsRes,
        foodsRes,
        habitsRes,
        exRes,
        sessionsRes,
        progressRes,
      ] = await Promise.allSettled([
        apiFetchProfile(),
        apiFetchMetrics(),
        apiFetchActivePlan(),
        apiFetchMeals(today),
        apiSearchFoods(''),
        apiFetchHabits(today),
        apiFetchExercises(),
        apiFetchWorkoutSessions(today),
        apiFetchProgressSummary(7),
      ]);

      const account = meRes.status === 'fulfilled' ? meRes.value : null;
      const metrics =
        metricsRes.status === 'fulfilled' ? metricsRes.value : null;

      if (metrics) {
        setMetricsSummary(metrics);
      }

      if (account?.profile) {
        const sp = account.profile;
        const gender: UserProfile['gender'] =
          sp.gender === 'male'
            ? 'Male'
            : sp.gender === 'female'
              ? 'Female'
              : 'Other';
        const goal: FitnessGoal =
          sp.goal_type === 'fat_loss'
            ? 'Lose Weight'
            : sp.goal_type === 'muscle_gain'
              ? 'Build Muscle'
              : sp.goal_type === 'posture_mobility'
                ? 'Posture & Mobility'
                : 'Improve Endurance';
        const activityLevel: ActivityLevel =
          sp.activity_level === 'very_active'
            ? 'Athlete'
            : sp.activity_level === 'active'
              ? 'Active'
              : sp.activity_level === 'sedentary'
                ? 'Sedentary'
                : 'Moderate';
        const dietPref = (sp.dietary_prefs?.diet_type || 'any') as DietPreference;
        const workoutLvl = (sp.workout_level || 'beginner') as WorkoutLevel;

        setProfile((prev) => ({
          ...prev,
          name: account.full_name,
          email: account.email,
          gender,
          age: sp.age,
          heightCm: Math.round(sp.height_cm),
          weightKg: Math.round(sp.weight_kg),
          goal,
          activityLevel,
          dietPreference: dietPref,
          workoutLevel: workoutLvl,
          equipment: Array.isArray(sp.equipment) ? sp.equipment : [],
          restrictions: Array.isArray(sp.restrictions) ? sp.restrictions : [],
          calorieGoal: metrics?.daily_calorie_target ?? prev.calorieGoal,
          waterGoalMl: metrics?.water_target_ml ?? prev.waterGoalMl,
          proteinGoalG:
            metrics?.macro_targets?.protein_g ?? prev.proteinGoalG,
          carbsGoalG: metrics?.macro_targets?.carbs_g ?? prev.carbsGoalG,
          fatGoalG: metrics?.macro_targets?.fats_g ?? prev.fatGoalG,
          sleepGoalHours: metrics?.sleep_target_hours ?? prev.sleepGoalHours,
        }));
      }

      const plan = planRes.status === 'fulfilled' ? planRes.value : null;
      if (plan) {
        setActivePlan(plan);
      }

      if (foodsRes.status === 'fulfilled') {
        setCuratedFoods(foodsRes.value);
      }

      if (mealsRes.status === 'fulfilled') {
        const mappedMeals: MealItem[] = (mealsRes.value.meals || []).map(
          (m: any) => {
            const firstItem = (m.items && m.items[0]) || {};
            const names = (m.items || []).map((it: any) => it.name).join(', ');
            return {
              id: m.id,
              foodId: firstItem.food_id ?? null,
              name: names || 'Logged Meal',
              category: mapCategory(m.meal_type || 'snack'),
              amountG: firstItem.amount,
              calories: Math.round(m.total_calories || 0),
              proteinG: Math.round(m.macros?.protein_g || 0),
              carbsG: Math.round(m.macros?.carbs_g || 0),
              fatG: Math.round(m.macros?.fats_g || 0),
              time: m.log_date,
              completed: true,
            };
          }
        );
        setMeals(mappedMeals);
      }

      if (habitsRes.status === 'fulfilled') {
        setWaterMl(Math.round(habitsRes.value.water_total_ml || 0));
        const waterEntries = (habitsRes.value.entries || [])
          .filter((e) => e.kind === 'water')
          .reverse()
          .map((e) => ({
            id: e.id,
            amountMl: Math.round(e.value),
            time: formatTime(e.occurred_at),
          }));
        setWaterLog(waterEntries);
        if (habitsRes.value.sleep_hours !== null) {
          setSleepHours(habitsRes.value.sleep_hours);
        }
      }

      const catalogExercises =
        exRes.status === 'fulfilled' ? exRes.value : [];
      const loggedSessions =
        sessionsRes.status === 'fulfilled' ? sessionsRes.value : [];
      const completedNames = new Set<string>();
      for (const s of loggedSessions) {
        for (const st of s.sets || []) {
          if (!st.skipped) {
            completedNames.add(String(st.exercise_name).toLowerCase());
          }
        }
      }

      if (plan?.plan_json?.days) {
        // Python weekday(): Monday=0..Sunday=6; JS getDay(): Sunday=0..Saturday=6
        const jsDay = new Date().getDay();
        const pyIdx = jsDay === 0 ? 6 : jsDay - 1;
        const todayDay =
          plan.plan_json.days.find((d) => d.day_index === pyIdx) ||
          plan.plan_json.days[0];
        const sourceExs =
          todayDay?.workout && todayDay.workout.length > 0
            ? todayDay.workout
            : catalogExercises.map((ex: any) => ({
                exercise_id: ex.id,
                name: ex.name,
                sets: 3,
                reps: 10,
                rest_sec: 60,
                instructions: ex.instructions,
                pose_rule_id: ex.pose_rule_id,
              }));

        const mappedExs: ExerciseItem[] = sourceExs.map(
          (ex: any, idx: number) => {
            const catItem = catalogExercises.find(
              (c: any) => c.id === ex.exercise_id || c.name === ex.name
            );
            return {
              id: ex.exercise_id || `plan-ex-${idx}`,
              exerciseId: ex.exercise_id || catItem?.id || null,
              name: ex.name,
              category: mapExerciseCategory(catItem?.muscle_group),
              targetMuscle: (catItem?.muscle_group || 'Full Body').replace(
                '_',
                ' & '
              ),
              setsReps: `${ex.sets || 3} sets × ${ex.reps || 10} reps`,
              sets: ex.sets || 3,
              reps: ex.reps || 10,
              restSec: ex.rest_sec || 60,
              instructions: ex.instructions || catItem?.instructions,
              poseRuleId: ex.pose_rule_id ?? catItem?.pose_rule_id ?? null,
              durationMin: 8,
              calories: 65,
              completed: completedNames.has(String(ex.name).toLowerCase()),
            };
          }
        );
        setExercises(mappedExs);
      } else if (catalogExercises.length > 0) {
        setExercises(
          catalogExercises.map((ex: any) => ({
            id: ex.id,
            exerciseId: ex.id,
            name: ex.name,
            category: mapExerciseCategory(ex.muscle_group),
            targetMuscle: (ex.muscle_group || 'Full Body').replace('_', ' & '),
            setsReps: '3 sets × 10 reps',
            sets: 3,
            reps: 10,
            restSec: 60,
            instructions: ex.instructions,
            poseRuleId: ex.pose_rule_id ?? null,
            durationMin: 8,
            calories: 65,
            completed: completedNames.has(String(ex.name).toLowerCase()),
          }))
        );
      }

      if (progressRes.status === 'fulfilled') {
        setProgressSeries(progressRes.value.series || []);
      }
    } finally {
      setIsSyncing(false);
    }
  }, []);

  const authenticate = useCallback(
    async (
      email: string,
      password: string,
      mode: 'login' | 'register',
      fullName?: string
    ) => {
      const response =
        mode === 'register'
          ? await apiRegister(email, password, fullName || '')
          : await apiLogin(email, password);

      setProfile((prev) => ({
        ...prev,
        email: response.email,
        name: response.full_name,
      }));
      setIsAuthenticated(true);
      setIsDemoSession(false);

      if (response.has_profile) {
        await syncAllFromBackend();
      }
      return response;
    },
    [syncAllFromBackend]
  );

  const startDemo = useCallback(async () => {
    await clearStoredToken();
    setIsAuthenticated(true);
    setIsDemoSession(true);
    setMetricsSummary(null);
    setActivePlan(null);
    setMeals(INITIAL_MEALS);
    setExercises(INITIAL_EXERCISES);
    setWaterMl(2000);
    setSleepHours(7.7);
  }, []);

  const signOut = useCallback(() => {
    setIsAuthenticated(false);
    setIsDemoSession(false);
    setMetricsSummary(null);
    setActivePlan(null);
    setProgressSeries([]);
    void apiLogout().catch((error: unknown) => {
      console.error('Backend logout failed; local session was cleared.', error);
    });
  }, []);

  const updateProfile = useCallback((updates: Partial<UserProfile>) => {
    setProfile((prev) => ({ ...prev, ...updates }));
  }, []);

  const addWater = useCallback(
    async (deltaMl: number) => {
      if (isDemoSession) {
        setWaterMl((prev) => Math.max(0, Math.min(5000, prev + deltaMl)));
        if (deltaMl > 0) {
          setWaterLog((prev) => [
            { id: `w-${Date.now()}`, amountMl: deltaMl, time: formatTime() },
            ...prev,
          ]);
        }
        return;
      }

      if (deltaMl > 0) {
        const created = await apiLogHabit({
          kind: 'water',
          value: deltaMl,
          unit: 'ml',
          local_date: todayIsoDate(),
          request_id: makeRequestId('water'),
        });
        setWaterMl((prev) => prev + Math.round(created.value));
        setWaterLog((prev) => [
          {
            id: created.id,
            amountMl: Math.round(created.value),
            time: formatTime(created.occurred_at),
          },
          ...prev,
        ]);
      } else if (deltaMl < 0 && waterLog.length > 0) {
        const latest = waterLog[0];
        await apiDeleteHabit(latest.id);
        setWaterLog((prev) => prev.slice(1));
        setWaterMl((prev) => Math.max(0, prev - latest.amountMl));
      }
    },
    [isDemoSession, waterLog]
  );

  const logSleep = useCallback(
    async (hours: number) => {
      const clamped = Math.max(1, Math.min(16, Number(hours.toFixed(1))));
      setSleepHours(clamped);
      if (!isDemoSession) {
        await apiLogHabit({
          kind: 'sleep',
          value: clamped,
          unit: 'hours',
          local_date: todayIsoDate(),
          request_id: makeRequestId('sleep'),
        });
      }
    },
    [isDemoSession]
  );

  const toggleMealCompleted = useCallback((id: string) => {
    setMeals((prev) =>
      prev.map((meal) =>
        meal.id === id ? { ...meal, completed: !meal.completed } : meal
      )
    );
  }, []);

  const deleteMealEntry = useCallback(
    async (id: string) => {
      setMeals((prev) => prev.filter((m) => m.id !== id));
      if (!isDemoSession) {
        await apiDeleteMeal(id).catch(() => {});
      }
    },
    [isDemoSession]
  );

  const addCustomMeal = useCallback(
    async (meal: {
      foodId?: string | null;
      name: string;
      category: MealCategory;
      amountG?: number;
      calories: number;
      proteinG: number;
      carbsG: number;
      fatG: number;
      source?: 'curated' | 'user-provided' | 'ai-confirmed';
    }) => {
      if (isDemoSession) {
        const next: MealItem = {
          id: `m-${Date.now()}`,
          foodId: meal.foodId ?? null,
          name: meal.name,
          category: meal.category,
          amountG: meal.amountG,
          calories: meal.calories,
          proteinG: meal.proteinG,
          carbsG: meal.carbsG,
          fatG: meal.fatG,
          time: formatTime(),
          completed: true,
        };
        setMeals((prev) => [next, ...prev]);
        return;
      }

      const saved = await apiLogMeal({
        log_date: todayIsoDate(),
        meal_type: meal.category.toLowerCase() as
          | 'breakfast'
          | 'lunch'
          | 'dinner'
          | 'snack',
        request_id: makeRequestId('meal'),
        items: [
          meal.foodId
            ? {
                food_id: meal.foodId,
                name: meal.name,
                amount: meal.amountG || 150,
                unit: 'g',
                source: meal.source || 'curated',
              }
            : {
                name: meal.name,
                amount: meal.amountG || 100,
                unit: 'g',
                calories: meal.calories,
                protein_g: meal.proteinG,
                carbs_g: meal.carbsG,
                fats_g: meal.fatG,
                source: meal.source || 'user-provided',
              },
        ],
      });

      const next: MealItem = {
        id: saved.id,
        foodId: meal.foodId ?? null,
        name: meal.name,
        category: meal.category,
        amountG: meal.amountG,
        calories: Math.round(saved.total_calories || meal.calories),
        proteinG: Math.round(saved.macros?.protein_g || meal.proteinG),
        carbsG: Math.round(saved.macros?.carbs_g || meal.carbsG),
        fatG: Math.round(saved.macros?.fats_g || meal.fatG),
        time: formatTime(),
        completed: true,
      };
      setMeals((prev) => [next, ...prev]);
    },
    [isDemoSession]
  );

  const addScannedFood = useCallback(
    async (preset: ScannedFoodPreset, category: MealCategory = 'Snack') => {
      await addCustomMeal({
        name: preset.name,
        category,
        calories: preset.calories,
        proteinG: preset.proteinG,
        carbsG: preset.carbsG,
        fatG: preset.fatG,
        source: 'ai-confirmed',
      });
    },
    [addCustomMeal]
  );

  const toggleExerciseCompleted = useCallback((id: string) => {
    setExercises((prev) =>
      prev.map((ex) => (ex.id === id ? { ...ex, completed: !ex.completed } : ex))
    );
  }, []);

  const value = useMemo(
    () => ({
      themeMode,
      theme,
      themeAnim,
      toggleTheme,
      setThemeMode,
      isAuthenticated,
      isDemoSession,
      isSyncing,
      profile,
      metricsSummary,
      activePlan,
      curatedFoods,
      progressSeries,
      stepsToday,
      activeCaloriesBurned,
      waterMl,
      waterLog,
      sleepHours,
      meals,
      exercises,
      authenticate,
      startDemo,
      signOut,
      syncAllFromBackend,
      updateProfile,
      addWater,
      logSleep,
      toggleMealCompleted,
      deleteMealEntry,
      addCustomMeal,
      addScannedFood,
      toggleExerciseCompleted,
    }),
    [
      themeMode,
      theme,
      themeAnim,
      toggleTheme,
      setThemeMode,
      isAuthenticated,
      isDemoSession,
      isSyncing,
      profile,
      metricsSummary,
      activePlan,
      curatedFoods,
      progressSeries,
      stepsToday,
      activeCaloriesBurned,
      waterMl,
      waterLog,
      sleepHours,
      meals,
      exercises,
      authenticate,
      startDemo,
      signOut,
      syncAllFromBackend,
      updateProfile,
      addWater,
      logSleep,
      toggleMealCompleted,
      deleteMealEntry,
      addCustomMeal,
      addScannedFood,
      toggleExerciseCompleted,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useAppContext(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useAppContext must be used inside AppProvider');
  }
  return ctx;
}
