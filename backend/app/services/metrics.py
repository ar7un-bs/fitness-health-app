from dataclasses import dataclass

ACTIVITY_FACTORS: dict[str, float] = {
    "sedentary": 1.2,
    "light": 1.375,
    "moderate": 1.55,
    "active": 1.725,
    "very_active": 1.9,
}

GOAL_CALORIE_DELTA: dict[str, int] = {
    "fat_loss": -400,
    "muscle_gain": 300,
    "improve_endurance": 0,
    "posture_mobility": 0,
    "general_fitness": 0,
    "maintenance": 0,
}


@dataclass(frozen=True)
class ComputedMetrics:
    is_eligible: bool
    bmi: float | None
    bmr: float | None
    tdee: float | None
    daily_calorie_target: int | None
    macro_targets: dict[str, int]
    water_target_ml: int
    sleep_target_hours: float
    note: str


def compute_health_metrics(
    *,
    age: int,
    gender: str,
    height_cm: float,
    weight_kg: float,
    activity_level: str,
    goal_type: str,
    safety_flags: list[str],
) -> ComputedMetrics:
    """Compute BMI, Mifflin-St Jeor BMR, TDEE, macros, and conservative hydration targets.

    Returns estimates only (not medical diagnoses). Users under 18 or with flagged
    safety concerns receive general guidance without automated restrictive targets.
    """
    is_eligible = age >= 18 and len(safety_flags) == 0
    if not is_eligible:
        return ComputedMetrics(
            is_eligible=False,
            bmi=None,
            bmr=None,
            tdee=None,
            daily_calorie_target=None,
            macro_targets={},
            water_target_ml=2000,
            sleep_target_hours=7.5,
            note="Eligibility or safety check flagged: general wellness tracking only; consult a qualified professional.",
        )

    height_m = height_cm / 100.0
    bmi = round(weight_kg / (height_m * height_m), 1)

    # Conservative adult hydration estimate (~32 ml/kg bounded to 1500-3500 ml)
    water_target_ml = int(max(1500, min(3500, round((weight_kg * 32) / 50) * 50)))

    if gender == "opt_out":
        return ComputedMetrics(
            is_eligible=True,
            bmi=bmi,
            bmr=None,
            tdee=None,
            daily_calorie_target=None,
            macro_targets={},
            water_target_ml=water_target_ml,
            sleep_target_hours=7.5,
            note="BMR/TDEE opted out; BMI and general wellness tracking enabled.",
        )

    sex_offset = 5.0 if gender.lower() == "male" else -161.0
    bmr = round((10.0 * weight_kg) + (6.25 * height_cm) - (5.0 * age) + sex_offset, 1)
    factor = ACTIVITY_FACTORS.get(activity_level, 1.55)
    tdee = round(bmr * factor, 1)

    delta = GOAL_CALORIE_DELTA.get(goal_type, 0)
    target_calories = max(1200, int(round(tdee + delta)))

    # Balanced macro split: 25% protein, 45% carbs, 30% fats
    protein_g = int(round((target_calories * 0.25) / 4.0))
    carbs_g = int(round((target_calories * 0.45) / 4.0))
    fats_g = int(round((target_calories * 0.30) / 9.0))

    return ComputedMetrics(
        is_eligible=True,
        bmi=bmi,
        bmr=bmr,
        tdee=tdee,
        daily_calorie_target=target_calories,
        macro_targets={"protein_g": protein_g, "carbs_g": carbs_g, "fats_g": fats_g},
        water_target_ml=water_target_ml,
        sleep_target_hours=7.5,
        note="Estimated targets for general wellness only, not a medical diagnosis.",
    )
