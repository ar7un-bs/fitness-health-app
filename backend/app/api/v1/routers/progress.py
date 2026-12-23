from datetime import date, timedelta
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.db.models import (
    ExerciseItem,
    FoodItem,
    HabitLog,
    MealLog,
    MetricSnapshot,
    Recommendation,
    User,
    UserProfile,
    WeeklyReview,
    WorkoutSession,
)
from app.db.session import get_db
from app.schemas.all import ReviewDecisionRequest
from app.services.planner import build_seven_day_plan
from app.services.weekly_review import evaluate_weekly_review

router = APIRouter(tags=["Progress & Weekly Reviews"])


@router.get("/progress/summary")
async def progress_summary(
    days: int = Query(default=7, ge=1, le=30),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    end_date = date.today()
    start_date = end_date - timedelta(days=days - 1)

    meals = (
        await db.execute(
            select(MealLog).where(MealLog.user_id == user.id, MealLog.log_date >= start_date, MealLog.log_date <= end_date)
        )
    ).scalars().all()
    habits = (
        await db.execute(
            select(HabitLog).where(
                HabitLog.user_id == user.id, HabitLog.local_date >= start_date, HabitLog.local_date <= end_date
            )
        )
    ).scalars().all()
    workouts = (
        await db.execute(
            select(WorkoutSession).where(
                WorkoutSession.user_id == user.id,
                WorkoutSession.log_date >= start_date,
                WorkoutSession.log_date <= end_date,
            )
        )
    ).scalars().all()

    series = []
    for offset in range(days):
        d = start_date + timedelta(days=offset)
        day_meals = [m for m in meals if m.log_date == d]
        day_habits = [h for h in habits if h.local_date == d]
        day_workouts = [w for w in workouts if w.log_date == d]

        water_ml = round(sum(h.value for h in day_habits if h.kind == "water"), 1) if any(h.kind == "water" for h in day_habits) else None
        sleep_h = next((h.value for h in reversed(day_habits) if h.kind == "sleep"), None)
        weight_kg = next((h.value for h in reversed(day_habits) if h.kind == "weight"), None)

        series.append(
            {
                "date": d.isoformat(),
                "calories": round(sum(m.total_calories for m in day_meals), 1) if day_meals else None,
                "water_ml": water_ml,
                "sleep_hours": sleep_h,
                "weight_kg": weight_kg,
                "workouts_completed": sum(1 for w in day_workouts if w.status == "completed"),
            }
        )

    return {"days": days, "start_date": start_date.isoformat(), "end_date": end_date.isoformat(), "series": series}


@router.post("/reviews/generate")
async def generate_weekly_review(user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    window_end = date.today()
    window_start = window_end - timedelta(days=6)

    # Reuse existing review for the same window if already generated
    existing = (
        await db.execute(
            select(WeeklyReview).where(
                WeeklyReview.user_id == user.id,
                WeeklyReview.window_start == window_start,
                WeeklyReview.window_end == window_end,
            )
        )
    ).scalar_one_or_none()
    if existing is not None:
        return existing

    active_plan = (
        await db.execute(
            select(Recommendation).where(Recommendation.user_id == user.id, Recommendation.status == "active")
        )
    ).scalar_one_or_none()
    snapshot = (
        await db.execute(
            select(MetricSnapshot).where(MetricSnapshot.user_id == user.id).order_by(MetricSnapshot.recorded_at.desc()).limit(1)
        )
    ).scalar_one_or_none()

    meals = (
        await db.execute(
            select(MealLog).where(MealLog.user_id == user.id, MealLog.log_date >= window_start, MealLog.log_date <= window_end)
        )
    ).scalars().all()
    workouts = (
        await db.execute(
            select(WorkoutSession).where(
                WorkoutSession.user_id == user.id,
                WorkoutSession.log_date >= window_start,
                WorkoutSession.log_date <= window_end,
            )
        )
    ).scalars().all()
    habits = (
        await db.execute(
            select(HabitLog).where(
                HabitLog.user_id == user.id, HabitLog.local_date >= window_start, HabitLog.local_date <= window_end
            )
        )
    ).scalars().all()

    result = evaluate_weekly_review(
        window_end=window_end,
        meals=meals,
        workouts=workouts,
        habits=habits,
        target_calories=snapshot.daily_calorie_target if snapshot else None,
    )

    proposed_plan_id = None
    if result["eligible"]:
        profile = (await db.execute(select(UserProfile).where(UserProfile.user_id == user.id))).scalar_one_or_none()
        if profile and profile.is_eligible:
            foods = (await db.execute(select(FoodItem))).scalars().all()
            exercises = (await db.execute(select(ExerciseItem))).scalars().all()
            plan_json = build_seven_day_plan(
                profile=profile,
                daily_calorie_target=snapshot.daily_calorie_target if snapshot else 2000,
                water_target_ml=snapshot.water_target_ml if snapshot else 2000,
                sleep_target_hours=snapshot.sleep_target_hours if snapshot else 7.5,
                foods=foods,
                exercises=exercises,
            )
            max_ver = (
                await db.execute(
                    select(func.coalesce(func.max(Recommendation.version), 0)).where(Recommendation.user_id == user.id)
                )
            ).scalar_one()
            draft = Recommendation(
                user_id=user.id,
                metric_snapshot_id=snapshot.id if snapshot else None,
                version=int(max_ver) + 1,
                status="draft",
                plan_json=plan_json,
                explanation=result["explanation"],
            )
            db.add(draft)
            await db.flush()
            proposed_plan_id = draft.id

    review = WeeklyReview(
        user_id=user.id,
        window_start=window_start,
        window_end=window_end,
        source_plan_id=active_plan.id if active_plan else None,
        proposed_plan_id=proposed_plan_id,
        coverage_json=result["coverage"],
        decision="pending" if result["eligible"] else "insufficient_data",
        explanation=result["explanation"],
    )
    db.add(review)
    await db.commit()
    await db.refresh(review)
    return review


@router.post("/reviews/{review_id}/decision")
async def decide_weekly_review(
    review_id: str,
    payload: ReviewDecisionRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    review = (
        await db.execute(select(WeeklyReview).where(WeeklyReview.id == review_id, WeeklyReview.user_id == user.id))
    ).scalar_one_or_none()
    if review is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Weekly review not found.")

    if review.decision not in {"pending"}:
        return review

    review.decision = payload.decision
    if payload.decision == "accepted" and review.proposed_plan_id:
        await db.execute(
            update(Recommendation)
            .where(Recommendation.user_id == user.id, Recommendation.status == "active")
            .values(status="archived")
        )
        await db.execute(
            update(Recommendation)
            .where(Recommendation.id == review.proposed_plan_id, Recommendation.user_id == user.id)
            .values(status="active", effective_from=date.today() + timedelta(days=1))
        )

    await db.commit()
    await db.refresh(review)
    return review
