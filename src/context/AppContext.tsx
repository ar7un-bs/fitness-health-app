import React, { createContext, useContext, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  LayoutAnimation,
  Platform,
  useColorScheme,
} from 'react-native';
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
  ExerciseItem,
  FitnessGoal,
  MealCategory,
  MealItem,
  ScannedFoodPreset,
  UserProfile,
} from '../types/health';
import {
  apiLogin,
  apiLogout,
  apiFetchMetrics,
  apiFetchProfile,
  apiRegister,
  clearStoredToken,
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
  profile: UserProfile;
  stepsToday: number;
  activeCaloriesBurned: number;
  waterMl: number;
  waterLog: { id: string; amountMl: number; time: string }[];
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
  updateProfile: (updates: Partial<UserProfile>) => void;
  addWater: (deltaMl: number) => void;
  toggleMealCompleted: (id: string) => void;
  addCustomMeal: (meal: {
    name: string;
    category: MealCategory;
    calories: number;
    proteinG: number;
    carbsG: number;
    fatG: number;
  }) => void;
  addScannedFood: (preset: ScannedFoodPreset, category?: MealCategory) => void;
  toggleExerciseCompleted: (id: string) => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

function formatNowTime(): string {
  const now = new Date();
  return now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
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
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_USER_PROFILE);
  const [stepsToday] = useState(8420);
  const [waterMl, setWaterMl] = useState(2000);
  const [waterLog, setWaterLog] = useState([
    { id: 'w1', amountMl: 500, time: '07:40 AM' },
    { id: 'w2', amountMl: 500, time: '11:15 AM' },
    { id: 'w3', amountMl: 500, time: '02:30 PM' },
    { id: 'w4', amountMl: 500, time: '05:20 PM' },
  ]);
  const [meals, setMeals] = useState<MealItem[]>(INITIAL_MEALS);
  const [exercises, setExercises] = useState<ExerciseItem[]>(INITIAL_EXERCISES);

  const theme = themeMode === 'dark' ? DARK_THEME : LIGHT_THEME;

  const setThemeMode = (nextMode: ThemeMode) => {
    if (nextMode === themeMode) return;
    if (Platform.OS !== 'web') {
      LayoutAnimation.configureNext({
        duration: 280,
        update: { type: LayoutAnimation.Types.easeInEaseOut },
      });
    }
    setThemeModeState(nextMode);
    Animated.timing(themeAnim, {
      toValue: nextMode === 'dark' ? 1 : 0,
      duration: 380,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: true,
    }).start();
  };

  const toggleTheme = () => {
    setThemeMode(themeMode === 'dark' ? 'light' : 'dark');
  };

  const activeCaloriesBurned = useMemo(() => {
    const workoutCalories = exercises
      .filter((item) => item.completed)
      .reduce((sum, item) => sum + item.calories, 0);
    return 285 + workoutCalories;
  }, [exercises]);

  const authenticate = async (
    email: string,
    password: string,
    mode: 'login' | 'register',
    fullName?: string
  ) => {
    const response =
      mode === 'register'
        ? await apiRegister(email, password, fullName || '')
        : await apiLogin(email, password);
    if (response.has_profile) {
      const [account, metrics] = await Promise.all([
        apiFetchProfile(),
        apiFetchMetrics(),
      ]);
      const savedProfile = account.profile;
      if (savedProfile) {
        const gender: UserProfile['gender'] =
          savedProfile.gender === 'male'
            ? 'Male'
            : savedProfile.gender === 'female'
              ? 'Female'
              : 'Other';
        const goal: FitnessGoal =
          savedProfile.goal_type === 'fat_loss'
            ? 'Lose Weight'
            : savedProfile.goal_type === 'muscle_gain'
              ? 'Build Muscle'
              : savedProfile.goal_type === 'posture_mobility'
                ? 'Posture & Mobility'
                : 'Improve Endurance';
        const activityLevel: ActivityLevel =
          savedProfile.activity_level === 'very_active'
            ? 'Athlete'
            : savedProfile.activity_level === 'active'
              ? 'Active'
              : savedProfile.activity_level === 'sedentary'
                ? 'Sedentary'
                : 'Moderate';
        setProfile((prev) => ({
          ...prev,
          name: response.full_name,
          email: response.email,
          gender,
          age: savedProfile.age,
          heightCm: savedProfile.height_cm,
          weightKg: savedProfile.weight_kg,
          goal,
          activityLevel,
          calorieGoal: metrics.daily_calorie_target ?? prev.calorieGoal,
          waterGoalMl: metrics.water_target_ml ?? prev.waterGoalMl,
        }));
      }
    } else {
      setProfile((prev) => ({
        ...prev,
        email: response.email,
        name: response.full_name,
      }));
    }
    setIsAuthenticated(true);
    setIsDemoSession(false);
    return response;
  };

  const startDemo = async () => {
    await clearStoredToken();
    setIsAuthenticated(true);
    setIsDemoSession(true);
  };

  const signOut = () => {
    setIsAuthenticated(false);
    setIsDemoSession(false);
    void apiLogout().catch((error: unknown) => {
      console.error('Backend logout failed; local session was cleared.', error);
    });
  };

  const updateProfile = (updates: Partial<UserProfile>) => {
    setProfile((prev) => ({ ...prev, ...updates }));
  };

  const addWater = (deltaMl: number) => {
    setWaterMl((prev) => Math.max(0, Math.min(5000, prev + deltaMl)));
    if (deltaMl > 0) {
      setWaterLog((prev) => [
        { id: `w-${Date.now()}`, amountMl: deltaMl, time: formatNowTime() },
        ...prev,
      ]);
    }
  };

  const toggleMealCompleted = (id: string) => {
    setMeals((prev) =>
      prev.map((meal) =>
        meal.id === id ? { ...meal, completed: !meal.completed } : meal
      )
    );
  };

  const addCustomMeal = (meal: {
    name: string;
    category: MealCategory;
    calories: number;
    proteinG: number;
    carbsG: number;
    fatG: number;
  }) => {
    const next: MealItem = {
      id: `m-${Date.now()}`,
      ...meal,
      time: formatNowTime(),
      completed: true,
    };
    setMeals((prev) => [next, ...prev]);
  };

  const addScannedFood = (
    preset: ScannedFoodPreset,
    category: MealCategory = 'Snack'
  ) => {
    addCustomMeal({
      name: preset.name,
      category,
      calories: preset.calories,
      proteinG: preset.proteinG,
      carbsG: preset.carbsG,
      fatG: preset.fatG,
    });
  };

  const toggleExerciseCompleted = (id: string) => {
    setExercises((prev) =>
      prev.map((ex) => (ex.id === id ? { ...ex, completed: !ex.completed } : ex))
    );
  };

  const value = useMemo(
    () => ({
      themeMode,
      theme,
      themeAnim,
      toggleTheme,
      setThemeMode,
      isAuthenticated,
      isDemoSession,
      profile,
      stepsToday,
      activeCaloriesBurned,
      waterMl,
      waterLog,
      meals,
      exercises,
      authenticate,
      startDemo,
      signOut,
      updateProfile,
      addWater,
      toggleMealCompleted,
      addCustomMeal,
      addScannedFood,
      toggleExerciseCompleted,
    }),
    [
      themeMode,
      theme,
      themeAnim,
      isAuthenticated,
      isDemoSession,
      profile,
      stepsToday,
      activeCaloriesBurned,
      waterMl,
      waterLog,
      meals,
      exercises,
      authenticate,
      startDemo,
      signOut,
      updateProfile,
      addWater,
      toggleMealCompleted,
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
