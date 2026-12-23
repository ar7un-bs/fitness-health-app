from typing import Sequence
from app.db.models import ExerciseItem, FoodItem, UserProfile

DAYS_OF_WEEK = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
DIFFICULTY_ORDER = {"beginner": 1, "intermediate": 2, "advanced": 3}


def _food_allowed(food: FoodItem, diet_pref: str | None, exclusions: set[str]) -> bool:
    allergens = {a.lower() for a in (food.allergen_tags or [])}
    if allergens & exclusions:
        return False
    food_name_lower = food.name.lower()
    if any(ex in food_name_lower for ex in exclusions):
        return False

    if diet_pref:
        pref = diet_pref.lower()
        tags = {t.lower() for t in (food.diet_tags or [])}
        if pref in {"vegetarian", "vegan"} and pref not in tags:
            return False
    return True


def _exercise_allowed(ex: ExerciseItem, user_equipment: set[str], max_level: str) -> bool:
    req = {e.lower() for e in (ex.required_equipment or [])}
    if not req.issubset(user_equipment):
        return False
    return DIFFICULTY_ORDER.get(ex.difficulty, 1) <= DIFFICULTY_ORDER.get(max_level, 1)


def build_seven_day_plan(
    *,
    profile: UserProfile,
    daily_calorie_target: int | None,
    water_target_ml: int,
    sleep_target_hours: float,
    foods: Sequence[FoodItem],
    exercises: Sequence[ExerciseItem],
) -> dict:
    """Deterministically build a 7-day diet and workout plan respecting all hard constraints."""
    diet_pref = (profile.dietary_prefs or {}).get("diet_type")
    exclusions = {str(x).strip().lower() for x in (profile.restrictions or []) if str(x).strip()}
    user_equipment = {str(x).strip().lower() for x in (profile.equipment or []) if str(x).strip()}

    allowed_foods = [f for f in foods if _food_allowed(f, diet_pref, exclusions)]
    by_meal: dict[str, list[FoodItem]] = {"breakfast": [], "lunch": [], "dinner": [], "snack": []}
    for f in allowed_foods:
        for mt in (f.meal_types or []):
            if mt in by_meal:
                by_meal[mt].append(f)

    if not by_meal["breakfast"] or not by_meal["lunch"] or not by_meal["dinner"]:
        raise ValueError(
            "No safe meal combination found for your dietary preferences and exclusions. Please adjust compatible preferences."
        )

    allowed_exercises = [e for e in exercises if _exercise_allowed(e, user_equipment, profile.workout_level)]
    if not allowed_exercises:
        raise ValueError(
            "No compatible exercises found for your equipment and workout level. Please review your equipment settings."
        )

    target_kcal = daily_calorie_target or 2000
    meal_share = {"breakfast": 0.25, "lunch": 0.35, "dinner": 0.30, "snack": 0.10}

    active_days = max(1, min(7, profile.available_days))
    workout_day_indices = set(range(0, 7, max(1, 7 // active_days)))
    while len(workout_day_indices) > active_days:
        workout_day_indices.pop()

    days = []
    for idx, day_name in enumerate(DAYS_OF_WEEK):
        meals_for_day = {}
        day_total_kcal = 0.0
        for mt, share in meal_share.items():
            pool = by_meal[mt] or allowed_foods
            chosen = pool[idx % len(pool)]
            desired_kcal = target_kcal * share
            ref_grams = chosen.reference_grams or 100.0
            grams = round((desired_kcal / max(1.0, chosen.calories_per_ref)) * ref_grams, 0)
            grams = max(50.0, min(600.0, grams))
            factor = grams / ref_grams
            kcal = round(chosen.calories_per_ref * factor, 1)
            day_total_kcal += kcal
            meals_for_day[mt] = {
                "food_id": chosen.id,
                "name": chosen.name,
                "amount_g": grams,
                "calories": kcal,
                "protein_g": round((chosen.protein_g or 0.0) * factor, 1),
                "carbs_g": round((chosen.carbs_g or 0.0) * factor, 1),
                "fats_g": round((chosen.fats_g or 0.0) * factor, 1),
            }

        is_workout_day = idx in workout_day_indices
        if is_workout_day:
            selected_exs = [
                {
                    "exercise_id": allowed_exercises[(idx + j) % len(allowed_exercises)].id,
                    "name": allowed_exercises[(idx + j) % len(allowed_exercises)].name,
                    "sets": 3,
                    "reps": 10 if profile.workout_level == "beginner" else 12,
                    "rest_sec": 60,
                    "instructions": allowed_exercises[(idx + j) % len(allowed_exercises)].instructions,
                    "pose_rule_id": allowed_exercises[(idx + j) % len(allowed_exercises)].pose_rule_id,
                }
                for j in range(min(4, len(allowed_exercises)))
            ]
        else:
            selected_exs = []

        days.append(
            {
                "day_index": idx,
                "day_name": day_name,
                "meals": meals_for_day,
                "estimated_calories": round(day_total_kcal, 1),
                "is_rest_day": not is_workout_day,
                "workout": selected_exs,
                "water_target_ml": water_target_ml,
                "sleep_target_hours": sleep_target_hours,
            }
        )

    return {
        "days": days,
        "constraints_applied": {
            "diet_type": diet_pref,
            "exclusions": sorted(exclusions),
            "equipment": sorted(user_equipment),
        },
    }
