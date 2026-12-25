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

## Backend (FastAPI)

The `backend/` directory contains the FastAPI app, account/profile APIs, rule-based
7-day plan generator, meal/workout/habit/progress APIs, upload and analysis-job
APIs, and the background worker for Gemini meal-photo analysis, pose estimation,
and media expiry cleanup. USDA lookup is **not implemented**; `USDA_API_KEY` is
currently a placeholder. The mobile app currently uses the backend for
authentication, profile setup, and plan generation; meal/workout/habit logging
and media-analysis screens still use local/demo data.

### Configure and run with Docker

```powershell
Copy-Item backend\.env.example backend\.env
# Edit backend\.env; Gemini and R2 values are optional for local Docker.
docker compose up --build
```

This starts PostgreSQL, the API at `http://localhost:8000`, and the background
worker. The API docs are available at `http://localhost:8000/docs`. Docker Compose
overrides `DATABASE_URL` to use its PostgreSQL service.

### Run the API locally without Docker

From the repository root:

```powershell
Copy-Item backend\.env.example backend\.env
```

Set `DATABASE_URL=sqlite+aiosqlite:///./fitness_dev.db` in `backend\.env`, then
install and launch with:

```powershell
Set-Location backend
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
uvicorn app.main:app --reload
```

In a second terminal, activate the same virtual environment from `backend\` and
run `python -m worker.main` for background analysis and cleanup.

### Connect the mobile app

Copy `.env.example` to `.env` and set `EXPO_PUBLIC_API_URL` to the machine
reachable from the device. `http://localhost:8000` works for web and most
simulators; Android emulator typically needs `http://10.0.2.2:8000`. A physical
phone needs the computer's LAN IP and both devices on the same network. Restart
Expo after changing this setting. Use HTTPS for deployed builds.

### Optional services

- Set `GEMINI_API_KEY` in `backend\.env` for meal-photo analysis and optional
  plan summaries. Without it, analysis requests return a manual-review result
  and plans use the deterministic rules.
- For Cloudflare R2, set `STORAGE_BACKEND=r2`, `R2_ENDPOINT_URL`,
  `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, and `R2_BUCKET_NAME`. The worker
  downloads R2 objects temporarily for analysis and removes its temporary copy
  afterwards. Keep raw uploads private; they expire after `MEDIA_TTL_HOURS`
  (24 by default).
- `USDA_API_KEY` is reserved for a future integration and is not used by the app.
- The Render blueprint provisions a separate background worker. Configure the
  same PostgreSQL `DATABASE_URL` for the API and worker, plus the R2 credentials
  for both services; separate Render services do not share local upload files.
  The worker is configured on Render's Starter plan.
