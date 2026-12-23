from datetime import date, timedelta
from typing import Sequence

from app.db.models import HabitLog, MealLog, WorkoutSession


def evaluate_weekly_review(
    *,
    window_end: date,
    meals: Sequence[MealLog],
    workouts: Sequence[WorkoutSession],
    habits: Sequence[HabitLog],
    target_calories: int | None,
) -> dict:
    """Compute 7-day coverage, adherence, and conservative adaptation proposal.

    Requires at least 4 days with activity logs; excludes missing days from averages
    and never automatically reduces calories or escalates exercise intensity.
    """
    window_start = window_end - timedelta(days=6)

    meal_days = {m.log_date for m in meals}
    workout_days = {w.log_date for w in workouts if w.status in {"completed", "partial"}}
    habit_days = {h.local_date for h in habits}
    active_logged_days = meal_days | workout_days | habit_days
    logged_days_count = len(active_logged_days)

    calories_by_day: dict[date, float] = {}
    for m in meals:
        calories_by_day[m.log_date] = calories_by_day.get(m.log_date, 0.0) + m.total_calories

    avg_calories = (
        round(sum(calories_by_day.values()) / len(calories_by_day), 1)
        if calories_by_day
        else None
    )

    weights = [h.value for h in sorted(habits, key=lambda x: x.occurred_at) if h.kind == "weight"]
    weight_delta_kg = round(weights[-1] - weights[0], 2) if len(weights) >= 2 else None

    coverage = {
        "window_start": window_start.isoformat(),
        "window_end": window_end.isoformat(),
        "logged_days": logged_days_count,
        "denominator_days": 7,
        "meal_logged_days": len(meal_days),
        "workout_completed_days": len(workout_days),
        "avg_logged_calories": avg_calories,
        "target_calories": target_calories,
        "weight_entries": len(weights),
        "weight_delta_kg": weight_delta_kg,
    }

    if logged_days_count < 4:
        return {
            "eligible": False,
            "coverage": coverage,
            "proposed_changes": None,
            "explanation": (
                f"Only {logged_days_count} of 7 days have logged activity (minimum 4 required). "
                "Keeping your current plan unchanged until more data is recorded."
            ),
        }

    proposed_changes = {
        "meal_variety_rotation": True,
        "schedule_note": "Rotate meal options for variety while keeping your reviewed calorie and macro targets unchanged.",
        "intensity_change": "none",
    }
    explanation = (
        f"Based on {logged_days_count}/7 logged days"
        + (f" (average {avg_calories} kcal on {len(calories_by_day)} meal-logged days)" if avg_calories else "")
        + ", we propose refreshing meal variety for the upcoming week while keeping your targets safe and steady."
    )

    return {
        "eligible": True,
        "coverage": coverage,
        "proposed_changes": proposed_changes,
        "explanation": explanation,
    }
