import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  BackHandler,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  DarkTheme,
  DefaultTheme,
  NavigationContainer,
  useNavigationContainerRef,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import {
  BottomTabBarProps,
  createBottomTabNavigator,
} from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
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
import { MenuHubScreen } from '../screens/MenuHubScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

const TAB_CONFIG: Record<
  keyof MainTabParamList,
  {
    label: string;
    activeIcon: keyof typeof Ionicons.glyphMap;
    inactiveIcon: keyof typeof Ionicons.glyphMap;
  }
> = {
  Dashboard: {
    label: 'Home',
    activeIcon: 'home',
    inactiveIcon: 'home-outline',
  },
  DietPlan: {
    label: 'Diet',
    activeIcon: 'nutrition',
    inactiveIcon: 'nutrition-outline',
  },
  WorkoutPlan: {
    label: 'Train',
    activeIcon: 'barbell',
    inactiveIcon: 'barbell-outline',
  },
  ProgressTracking: {
    label: 'Stats',
    activeIcon: 'stats-chart',
    inactiveIcon: 'stats-chart-outline',
  },
  MenuHub: {
    label: 'Menu',
    activeIcon: 'grid',
    inactiveIcon: 'grid-outline',
  },
};

function FloatingCapsuleDock({ state, navigation }: BottomTabBarProps) {
  const { theme } = useAppContext();
  const insets = useSafeAreaInsets();
  const bottomOffset = Math.max(insets.bottom, 10) + 8;
  const [dockWidth, setDockWidth] = useState(0);
  const selectedTab = useRef(new Animated.Value(state.index)).current;
  const tabWidth = Math.max(0, dockWidth - styles.dockCapsule.paddingHorizontal * 2)
    / state.routes.length;

  useEffect(() => {
    Animated.spring(selectedTab, {
      toValue: state.index,
      stiffness: 110,
      damping: 24,
      mass: 0.9,
      useNativeDriver: true,
    }).start();
  }, [selectedTab, state.index]);

  return (
    <View
      pointerEvents="box-none"
      style={[styles.dockWrapper, { bottom: bottomOffset }]}
    >
      <View
        style={[
          styles.dockCapsule,
          {
            backgroundColor: theme.dockBg,
            borderColor: theme.border,
          },
        ]}
        onLayout={(event) => setDockWidth(event.nativeEvent.layout.width)}
      >
        {tabWidth > 0 ? (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.dockSelection,
              {
                width: tabWidth,
                backgroundColor: theme.dockActiveBg,
                transform: [{ translateX: Animated.multiply(selectedTab, tabWidth) }],
              },
            ]}
          />
        ) : null}
        {state.routes.map((route, index) => {
          const routeName = route.name as keyof MainTabParamList;
          const cfg = TAB_CONFIG[routeName];
          const isFocused = state.index === index;

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };

          return (
            <TouchableOpacity
              key={route.key}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              onPress={onPress}
              activeOpacity={0.85}
              style={styles.dockTab}
            >
              <Ionicons
                name={isFocused ? cfg.activeIcon : cfg.inactiveIcon}
                size={19}
                color={isFocused ? theme.dockActiveIcon : theme.dockInactiveIcon}
              />
              {isFocused ? (
                <Text
                  style={[
                    styles.dockActiveLabel,
                    { color: theme.dockActiveIcon },
                  ]}
                >
                  {cfg.label}
                </Text>
              ) : null}
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

function MainTabsNavigator() {
  const { theme } = useAppContext();
  return (
    <Tab.Navigator
      tabBar={(props) => <FloatingCapsuleDock {...props} />}
      detachInactiveScreens={false}
      screenOptions={{
        headerShown: false,
        animation: 'fade',
        sceneStyle: { backgroundColor: theme.bg },
      }}
    >
      <Tab.Screen name="Dashboard" component={DashboardScreen} />
      <Tab.Screen name="DietPlan" component={DietPlanScreen} />
      <Tab.Screen name="WorkoutPlan" component={WorkoutPlanScreen} />
      <Tab.Screen name="ProgressTracking" component={ProgressTrackingScreen} />
      <Tab.Screen name="MenuHub" component={MenuHubScreen} />
    </Tab.Navigator>
  );
}

export function AppNavigator() {
  const { theme, themeMode } = useAppContext();
  const navigationRef = useNavigationContainerRef();

  useEffect(() => {
    const onBackPress = () => {
      if (!navigationRef.isReady()) {
        return false;
      }

      if (navigationRef.canGoBack()) {
        navigationRef.goBack();
        return true;
      }

      Alert.alert(
        'Exit App',
        'Are you sure you want to exit the app?',
        [
          { text: 'Cancel', style: 'cancel', onPress: () => {} },
          {
            text: 'Exit',
            style: 'destructive',
            onPress: () => BackHandler.exitApp(),
          },
        ],
        { cancelable: true }
      );
      return true;
    };

    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      onBackPress
    );
    return () => subscription.remove();
  }, [navigationRef]);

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
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <NavigationContainer ref={navigationRef} theme={navTheme}>
        <Stack.Navigator
          initialRouteName="Splash"
          screenOptions={{
            headerShown: false,
            animation: 'fade',
            animationDuration: 300,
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
    </View>
  );
}

const styles = StyleSheet.create({
  dockWrapper: {
    position: 'absolute',
    left: 18,
    right: 18,
    alignItems: 'center',
  },
  dockCapsule: {
    width: '100%',
    maxWidth: 420,
    height: 62,
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    shadowColor: '#000',
    shadowOpacity: 0.24,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 12,
  },
  dockSelection: {
    position: 'absolute',
    left: 8,
    top: 7,
    height: 46,
    borderRadius: 23,
  },
  dockTab: {
    flex: 1,
    height: 46,
    paddingHorizontal: 4,
    borderRadius: 23,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  dockActiveLabel: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
});
