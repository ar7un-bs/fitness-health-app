import React from 'react';
import { DarkTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { MainTabParamList, RootStackParamList } from '../types/navigation';
import { COLORS } from '../theme/colors';
import { SplashScreen } from '../screens/SplashScreen';
import { AuthScreen } from '../screens/AuthScreen';
import { ProfileSetupScreen } from '../screens/ProfileSetupScreen';
import { DashboardScreen } from '../screens/DashboardScreen';
import { HealthMetricsScreen } from '../screens/HealthMetricsScreen';
import { DietPlanScreen } from '../screens/DietPlanScreen';
import { WorkoutPlanScreen } from '../screens/WorkoutPlanScreen';
import { WaterSleepScreen } from '../screens/WaterSleepScreen';
import { ProgressTrackingScreen } from '../screens/ProgressTrackingScreen';
import { FoodScannerScreen } from '../screens/FoodScannerScreen';
import { PostureCheckerScreen } from '../screens/PostureCheckerScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

const AppDarkTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: COLORS.bg,
    card: COLORS.bgElevated,
    text: COLORS.textPrimary,
    border: COLORS.border,
    primary: COLORS.lime,
  },
};

function MainTabsNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: {
          backgroundColor: COLORS.bgElevated,
          borderTopColor: COLORS.border,
          borderTopWidth: 1,
          height: 66,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarActiveTintColor: COLORS.lime,
        tabBarInactiveTintColor: COLORS.textMuted,
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '700',
        },
        tabBarIcon: ({ color, size, focused }) => {
          const iconMap: Record<
            keyof MainTabParamList,
            keyof typeof Ionicons.glyphMap
          > = {
            Dashboard: focused ? 'grid' : 'grid-outline',
            DietPlan: focused ? 'nutrition' : 'nutrition-outline',
            WorkoutPlan: focused ? 'barbell' : 'barbell-outline',
            ProgressTracking: focused ? 'trending-up' : 'trending-up-outline',
          };
          return <Ionicons name={iconMap[route.name]} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{ title: 'Dashboard' }}
      />
      <Tab.Screen
        name="DietPlan"
        component={DietPlanScreen}
        options={{ title: 'Diet' }}
      />
      <Tab.Screen
        name="WorkoutPlan"
        component={WorkoutPlanScreen}
        options={{ title: 'Workouts' }}
      />
      <Tab.Screen
        name="ProgressTracking"
        component={ProgressTrackingScreen}
        options={{ title: 'Progress' }}
      />
    </Tab.Navigator>
  );
}

export function AppNavigator() {
  return (
    <NavigationContainer theme={AppDarkTheme}>
      <Stack.Navigator
        initialRouteName="Splash"
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
          contentStyle: { backgroundColor: COLORS.bg },
        }}
      >
        <Stack.Screen name="Splash" component={SplashScreen} />
        <Stack.Screen name="Auth" component={AuthScreen} />
        <Stack.Screen name="ProfileSetup" component={ProfileSetupScreen} />
        <Stack.Screen name="MainTabs" component={MainTabsNavigator} />
        <Stack.Screen name="HealthMetrics" component={HealthMetricsScreen} />
        <Stack.Screen name="WaterSleep" component={WaterSleepScreen} />
        <Stack.Screen name="FoodScanner" component={FoodScannerScreen} />
        <Stack.Screen name="PostureChecker" component={PostureCheckerScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
