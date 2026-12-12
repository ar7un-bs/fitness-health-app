import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import {
  DarkTheme,
  DefaultTheme,
  NavigationContainer,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { MainTabParamList, RootStackParamList } from '../types/navigation';
import { useAppContext } from '../context/AppContext';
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

function MainTabsNavigator() {
  const { theme } = useAppContext();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarShowLabel: false,
        tabBarStyle: {
          position: 'absolute',
          left: 20,
          right: 20,
          bottom: Platform.OS === 'ios' ? 22 : 16,
          height: 64,
          borderRadius: 999,
          backgroundColor: theme.dockBg,
          borderTopWidth: 0,
          elevation: 10,
          shadowColor: '#000',
          shadowOpacity: 0.22,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: 8 },
          paddingHorizontal: 10,
          paddingBottom: 0,
        },
        tabBarItemStyle: {
          height: 64,
          justifyContent: 'center',
          alignItems: 'center',
        },
        tabBarIcon: ({ focused }) => {
          const iconMap: Record<
            keyof MainTabParamList,
            keyof typeof Ionicons.glyphMap
          > = {
            Dashboard: focused ? 'home' : 'home-outline',
            DietPlan: focused ? 'nutrition' : 'nutrition-outline',
            WorkoutPlan: focused ? 'barbell' : 'barbell-outline',
            ProgressTracking: focused ? 'stats-chart' : 'stats-chart-outline',
          };

          return (
            <View
              style={[
                styles.dockItem,
                focused && { backgroundColor: theme.dockActiveBg },
              ]}
            >
              <Ionicons
                name={iconMap[route.name]}
                size={21}
                color={focused ? theme.dockActiveIcon : theme.dockInactiveIcon}
              />
            </View>
          );
        },
      })}
    >
      <Tab.Screen name="Dashboard" component={DashboardScreen} />
      <Tab.Screen name="DietPlan" component={DietPlanScreen} />
      <Tab.Screen name="WorkoutPlan" component={WorkoutPlanScreen} />
      <Tab.Screen name="ProgressTracking" component={ProgressTrackingScreen} />
    </Tab.Navigator>
  );
}

export function AppNavigator() {
  const { theme, themeMode } = useAppContext();

  const baseTheme = themeMode === 'dark' ? DarkTheme : DefaultTheme;
  const navTheme = {
    ...baseTheme,
    colors: {
      ...baseTheme.colors,
      background: theme.bg,
      card: theme.bgElevated,
      text: theme.textPrimary,
      border: theme.border,
      primary: theme.accent,
    },
  };

  return (
    <NavigationContainer theme={navTheme}>
      <Stack.Navigator
        initialRouteName="Splash"
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
          contentStyle: { backgroundColor: theme.bg },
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

const styles = StyleSheet.create({
  dockItem: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
