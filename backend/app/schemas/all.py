from datetime import date, datetime
from typing import Literal
from pydantic import BaseModel, EmailStr, Field


# --- Auth ---
class RegisterRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    accepted_privacy_notice: bool = True
    accepted_wellness_disclaimer: bool = True


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class AuthResponse(BaseModel):
    user_id: str
    email: EmailStr
    full_name: str
    access_token: str
    token_type: str = "bearer"
    expires_at: datetime
    has_profile: bool


# --- Profile & Metrics ---
class ProfileUpsertRequest(BaseModel):
    age: int = Field(ge=13, le=100)
    gender: Literal["male", "female", "opt_out"] = "opt_out"
    height_cm: float = Field(ge=100.0, le=250.0)
    weight_kg: float = Field(ge=30.0, le=300.0)
    activity_level: Literal["sedentary", "light", "moderate", "active", "very_active"] = "moderate"
    goal_type: Literal[
        "fat_loss",
        "muscle_gain",
        "improve_endurance",
        "posture_mobility",
        "general_fitness",
        "maintenance",
    ] = "general_fitness"
    workout_level: Literal["beginner", "intermediate", "advanced"] = "beginner"
    dietary_prefs: dict = Field(default_factory=dict)
    restrictions: list[str] = Field(default_factory=list)
    equipment: list[str] = Field(default_factory=list)
    available_days: int = Field(default=4, ge=1, le=7)
    timezone: str = "Asia/Kolkata"
    unit_preference: Literal["metric", "imperial"] = "metric"
    ai_consent: bool = True
    safety_flags: list[str] = Field(default_factory=list)


class MetricsSummaryResponse(BaseModel):
    is_eligible: bool
    bmi: float | None
    bmr: float | None
    tdee: float | None
    daily_calorie_target: int | None
    macro_targets: dict[str, int]
    water_target_ml: int
    sleep_target_hours: float
    rule_version: str
    note: str


# --- Plans ---
class PlanResponse(BaseModel):
    id: str
    version: int
    status: str
    effective_from: date | None
    plan_json: dict
    explanation: str
    created_at: datetime


# --- Meals & Foods ---
class MealItemInput(BaseModel):
    food_id: str | None = None
    name: str = Field(min_length=1, max_length=160)
    amount: float = Field(gt=0)
    unit: str = "g"
    calories: float | None = Field(default=None, ge=0)
    protein_g: float | None = Field(default=None, ge=0)
    carbs_g: float | None = Field(default=None, ge=0)
    fats_g: float | None = Field(default=None, ge=0)
    source: Literal["curated", "usda", "openfoodfacts", "user-provided", "ai-confirmed"] = "curated"


class MealCreateRequest(BaseModel):
    log_date: date
    meal_type: Literal["breakfast", "lunch", "dinner", "snack"]
    request_id: str = Field(min_length=4, max_length=64)
    items: list[MealItemInput] = Field(min_length=1)


class MealUpdateRequest(BaseModel):
    meal_type: Literal["breakfast", "lunch", "dinner", "snack"] | None = None
    items: list[MealItemInput] | None = None


# --- Media & Analysis Jobs ---
class UploadUrlRequest(BaseModel):
    kind: Literal["meal_photo", "workout_video"]
    content_type: str = "image/jpeg"


class AnalysisJobCreateRequest(BaseModel):
    asset_id: str
    kind: Literal["food", "posture"]
    exercise_name: Literal["squat", "pushup"] | None = None


# --- Workouts ---
class WorkoutSetInput(BaseModel):
    exercise_id: str | None = None
    exercise_name: str
    set_number: int = Field(ge=1)
    reps: int | None = Field(default=None, ge=0)
    duration_sec: int | None = Field(default=None, ge=0)
    effort: int | None = Field(default=None, ge=1, le=10)
    skipped: bool = False


class WorkoutSessionCreateRequest(BaseModel):
    plan_id: str | None = None
    log_date: date
    status: Literal["in_progress", "completed", "partial", "discarded"] = "completed"
    request_id: str = Field(min_length=4, max_length=64)
    notes: str = ""
    sets: list[WorkoutSetInput] = Field(default_factory=list)


# --- Habits ---
class HabitCreateRequest(BaseModel):
    kind: Literal["water", "sleep", "weight"]
    value: float = Field(gt=0)
    unit: str  # ml | hours | kg | lbs
    local_date: date
    request_id: str = Field(min_length=4, max_length=64)


class HabitUpdateRequest(BaseModel):
    value: float = Field(gt=0)
    unit: str | None = None


# --- Weekly Review ---
class ReviewDecisionRequest(BaseModel):
    decision: Literal["accepted", "rejected"]
