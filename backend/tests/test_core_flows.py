from datetime import date, timedelta
from app.db.models import ExerciseItem, FoodItem, HabitLog, MealLog, UserProfile
from app.services.metrics import compute_health_metrics
from app.services.planner import build_seven_day_plan
from app.services.weekly_review import evaluate_weekly_review


def test_metrics_mifflin_st_jeor_and_opt_out():
    res = compute_health_metrics(
        age=25,
        gender="male",
        height_cm=175.0,
        weight_kg=70.0,
        activity_level="moderate",
        goal_type="general_fitness",
        safety_flags=[],
    )
    assert res.is_eligible is True
    assert res.bmi == 22.9
    assert res.bmr == 1673.8
    assert res.tdee == 2594.4
    assert res.daily_calorie_target == 2594

    opt_out = compute_health_metrics(
        age=25,
        gender="opt_out",
        height_cm=175.0,
        weight_kg=70.0,
        activity_level="moderate",
        goal_type="general_fitness",
        safety_flags=[],
    )
    assert opt_out.is_eligible is True
    assert opt_out.bmr is None
    assert opt_out.daily_calorie_target is None


def test_metrics_safety_exclusion():
    res = compute_health_metrics(
        age=17,
        gender="female",
        height_cm=160.0,
        weight_kg=55.0,
        activity_level="light",
        goal_type="fat_loss",
        safety_flags=[],
    )
    assert res.is_eligible is False
    assert res.daily_calorie_target is None


def test_non_calorie_goals_use_maintenance_calorie_targets():
    for goal_type in ("improve_endurance", "posture_mobility"):
        res = compute_health_metrics(
            age=25,
            gender="female",
            height_cm=165.0,
            weight_kg=60.0,
            activity_level="moderate",
            goal_type=goal_type,
            safety_flags=[],
        )
        baseline = compute_health_metrics(
            age=25,
            gender="female",
            height_cm=165.0,
            weight_kg=60.0,
            activity_level="moderate",
            goal_type="general_fitness",
            safety_flags=[],
        )
        assert res.daily_calorie_target == baseline.daily_calorie_target


def test_planner_respects_allergies_and_equipment():
    profile = UserProfile(
        user_id="u1",
        age=24,
        gender="female",
        height_cm=165.0,
        weight_kg=60.0,
        dietary_prefs={"diet_type": "vegetarian"},
        restrictions=["peanuts"],
        equipment=[],
        available_days=3,
        workout_level="beginner",
    )
    foods = [
        FoodItem(id="f1", name="Peanut Smoothie", calories_per_ref=150, diet_tags=["vegetarian"], allergen_tags=["peanuts"], meal_types=["breakfast"]),
        FoodItem(id="f2", name="Idli Sambar", calories_per_ref=115, diet_tags=["vegetarian"], allergen_tags=[], meal_types=["breakfast"]),
        FoodItem(id="f3", name="Dal Rice", calories_per_ref=130, diet_tags=["vegetarian"], allergen_tags=[], meal_types=["lunch", "dinner"]),
    ]
    exercises = [
        ExerciseItem(id="e1", name="Dumbbell Curl", difficulty="beginner", required_equipment=["dumbbells"], instructions="Curl"),
        ExerciseItem(id="e2", name="Bodyweight Squat", difficulty="beginner", required_equipment=[], instructions="Squat"),
    ]
    plan = build_seven_day_plan(
        profile=profile,
        daily_calorie_target=1800,
        water_target_ml=2000,
        sleep_target_hours=7.5,
        foods=foods,
        exercises=exercises,
    )
    assert len(plan["days"]) == 7
    for d in plan["days"]:
        assert d["meals"]["breakfast"]["name"] != "Peanut Smoothie"
        for ex in d["workout"]:
            assert ex["name"] == "Bodyweight Squat"


def test_weekly_review_insufficient_history():
    today = date.today()
    meals = [MealLog(user_id="u1", log_date=today, meal_type="lunch", request_id="r1", total_calories=600)]
    habits = [HabitLog(user_id="u1", kind="water", value=500, unit="ml", local_date=today - timedelta(days=1), request_id="r2")]
    res = evaluate_weekly_review(window_end=today, meals=meals, workouts=[], habits=habits, target_calories=2000)
    assert res["eligible"] is False
    assert res["coverage"]["logged_days"] == 2
