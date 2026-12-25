export type FitnessGoal =
  | 'Lose Weight'
  | 'Build Muscle'
  | 'Improve Endurance'
  | 'Posture & Mobility';

export type ActivityLevel = 'Sedentary' | 'Moderate' | 'Active' | 'Athlete';
export type DietPreference = 'any' | 'vegetarian' | 'vegan' | 'non_vegetarian';
export type WorkoutLevel = 'beginner' | 'intermediate' | 'advanced';

export interface UserProfile {
  name: string;
  email: string;
  gender: 'Male' | 'Female' | 'Other';
  age: number;
  heightCm: number;
  weightKg: number;
  goal: FitnessGoal;
  activityLevel: ActivityLevel;
  dietPreference: DietPreference;
  workoutLevel: WorkoutLevel;
  equipment: string[];
  restrictions: string[];
  stepGoal: number;
  calorieGoal: number;
  waterGoalMl: number;
  proteinGoalG: number;
  carbsGoalG: number;
  fatGoalG: number;
  sleepGoalHours: number;
}

export type MealCategory = 'Breakfast' | 'Lunch' | 'Snack' | 'Dinner';

export interface MealItem {
  id: string;
  foodId?: string | null;
  name: string;
  category: MealCategory;
  amountG?: number;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  time: string;
  completed: boolean;
}

export type WorkoutCategory = 'Strength' | 'HIIT' | 'Cardio' | 'Mobility';

export interface ExerciseItem {
  id: string;
  exerciseId?: string | null;
  name: string;
  category: WorkoutCategory;
  targetMuscle: string;
  setsReps: string;
  sets?: number;
  reps?: number;
  restSec?: number;
  instructions?: string;
  poseRuleId?: 'squat' | 'pushup' | null;
  durationMin: number;
  calories: number;
  completed: boolean;
}

export interface ScannedFoodPreset {
  id: string;
  name: string;
  barcode: string;
  serving: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  healthScore: number;
  confidence: string;
  tags: string[];
}

export interface PostureAssessment {
  mode: 'Standing' | 'Desk Sitting' | 'Squat Form';
  score: number;
  neckTiltDeg: number;
  shoulderDeltaDeg: number;
  spineStatus: string;
  pelvisStatus: string;
  cues: string[];
  stretches: { name: string; duration: string; target: string }[];
}

export interface BackendMetricsSummary {
  is_eligible: boolean;
  bmi: number | null;
  bmr: number | null;
  tdee: number | null;
  daily_calorie_target: number | null;
  macro_targets: {
    protein_g?: number;
    carbs_g?: number;
    fats_g?: number;
  };
  water_target_ml: number;
  sleep_target_hours: number;
  rule_version: string;
  note: string;
}

export interface BackendPlanMeal {
  food_id: string;
  name: string;
  amount_g: number;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fats_g: number;
}

export interface BackendPlanExercise {
  exercise_id: string;
  name: string;
  sets: number;
  reps: number;
  rest_sec: number;
  instructions: string;
  pose_rule_id?: 'squat' | 'pushup' | null;
}

export interface BackendPlanDay {
  day_index: number;
  day_name: string;
  meals: Record<'breakfast' | 'lunch' | 'dinner' | 'snack', BackendPlanMeal>;
  estimated_calories: number;
  is_rest_day: boolean;
  workout: BackendPlanExercise[];
  water_target_ml: number;
  sleep_target_hours: number;
}

export interface BackendPlan {
  id: string;
  version: number;
  status: string;
  effective_from: string | null;
  plan_json: {
    days: BackendPlanDay[];
    constraints_applied?: {
      diet_type?: string | null;
      exclusions?: string[];
      equipment?: string[];
    };
  };
  explanation: string;
  created_at: string;
}

export interface BackendFoodItem {
  id: string;
  name: string;
  source: string;
  reference_grams: number;
  calories_per_ref: number;
  protein_g: number;
  carbs_g: number;
  fats_g: number;
  diet_tags: string[];
  allergen_tags: string[];
}

export interface BackendProgressDay {
  date: string;
  calories: number | null;
  water_ml: number | null;
  sleep_hours: number | null;
  weight_kg: number | null;
  workouts_completed: number;
}

export interface BackendWeeklyReview {
  id: string;
  window_start: string;
  window_end: string;
  proposed_plan_id: string | null;
  coverage_json: {
    logged_days?: number;
    meals_logged?: number;
    workouts_completed?: number;
    avg_water_ml?: number | null;
    avg_sleep_hours?: number | null;
  };
  decision: 'pending' | 'insufficient_data' | 'accepted' | 'rejected';
  explanation: string;
}

export interface BackendAnalysisJob {
  job_id: string;
  kind: 'food' | 'posture';
  exercise_name?: 'squat' | 'pushup' | null;
  status: 'queued' | 'processing' | 'completed' | 'failed' | 'unable_to_assess';
  attempts?: number;
  result?: Record<string, any> | null;
  error_code?: string | null;
  error_message?: string | null;
}
