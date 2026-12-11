# VitalPulse — Fitness & Health Monitoring App (Phase 1)

A dark-mode React Native (Expo SDK 58 + TypeScript) fitness and health monitoring mobile application inspired by the Orbix Studio wellness UI.

## Prerequisites Verified
- **VS Code**: Installed
- **Node.js (LTS)**: v26.15.0
- **Python**: 3.12.5
- **Expo / React Native**: Expo `~58.1.2`, React Native `0.88.2`, TypeScript `~6.0.3`

## Implemented Screens (11 / 11)
1. **Splash Screen** (`src/screens/SplashScreen.tsx`)
2. **Registration & Login** (`src/screens/AuthScreen.tsx`)
3. **User Profile Setup** (`src/screens/ProfileSetupScreen.tsx`)
4. **Dashboard** (`src/screens/DashboardScreen.tsx`)
5. **Health Metrics** (`src/screens/HealthMetricsScreen.tsx`)
6. **Diet Plan** (`src/screens/DietPlanScreen.tsx`)
7. **Workout Plan** (`src/screens/WorkoutPlanScreen.tsx`)
8. **Water & Sleep** (`src/screens/WaterSleepScreen.tsx`)
9. **Progress Tracking** (`src/screens/ProgressTrackingScreen.tsx`)
10. **Food Scanner** (`src/screens/FoodScannerScreen.tsx`)
11. **Posture Checker** (`src/screens/PostureCheckerScreen.tsx`)

## Running Locally
```powershell
npm start        # Start Expo Metro bundler (Expo Go QR / dev client)
npm run android  # Launch on Android emulator / device
npm run ios      # Launch on iOS simulator (macOS)
npm run web      # Launch web preview
```

> Note: On Windows PowerShell where script execution policy restricts `.ps1` shims, use `npx.cmd` or `npm.cmd` (or run from Command Prompt / Git Bash).
