import { NavigatorScreenParams } from '@react-navigation/native';

export type MainTabParamList = {
  Dashboard: undefined;
  DietPlan: undefined;
  WorkoutPlan: undefined;
  ProgressTracking: undefined;
  MenuHub: undefined;
};

export type RootStackParamList = {
  Splash: undefined;
  Auth: { initialMode?: 'login' | 'register' } | undefined;
  ProfileSetup: { isEditing?: boolean } | undefined;
  MainTabs: NavigatorScreenParams<MainTabParamList> | undefined;
  HealthMetrics: undefined;
  WaterSleep: undefined;
  FoodScanner: undefined;
  PostureChecker: undefined;
};
