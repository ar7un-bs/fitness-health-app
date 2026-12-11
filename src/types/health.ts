export type FitnessGoal =
  | 'Lose Weight'
  | 'Build Muscle'
  | 'Improve Endurance'
  | 'Posture & Mobility';

export type ActivityLevel = 'Sedentary' | 'Moderate' | 'Active' | 'Athlete';

export interface UserProfile {
  name: string;
  email: string;
  gender: 'Male' | 'Female' | 'Other';
  age: number;
  heightCm: number;
  weightKg: number;
  goal: FitnessGoal;
  activityLevel: ActivityLevel;
  stepGoal: number;
  calorieGoal: number;
  waterGoalMl: number;
  proteinGoalG: number;
}

export type MealCategory = 'Breakfast' | 'Lunch' | 'Snack' | 'Dinner';

export interface MealItem {
  id: string;
  name: string;
  category: MealCategory;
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
  name: string;
  category: WorkoutCategory;
  targetMuscle: string;
  setsReps: string;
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
