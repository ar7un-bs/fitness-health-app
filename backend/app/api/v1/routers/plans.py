from datetime import date
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.db.models import ExerciseItem, FoodItem, MetricSnapshot, Recommendation, User, UserProfile
from app.db.session import get_db
from app.schemas.all import PlanResponse
from app.services.gemini_adapter import explain_plan_text
from app.services.planner import build_seven_day_plan

router = APIRouter(prefix="/plans", tags=["Plans"])


@router.post("/generate", response_model=PlanResponse, status_code=status.HTTP_201_CREATED)
async def generate_plan(user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    profile = (await db.execute(select(UserProfile).where(UserProfile.user_id == user.id))).scalar_one_or_none()
    if profile is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Complete your profile before generating a plan.")
    if not profile.is_eligible:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Automated personalized plans are disabled due to eligibility/safety flags.",
        )

    snapshot = (
        await db.execute(
            select(MetricSnapshot).where(MetricSnapshot.user_id == user.id).order_by(MetricSnapshot.recorded_at.desc()).limit(1)
        )
    ).scalar_one_or_none()

    foods = (await db.execute(select(FoodItem))).scalars().all()
    exercises = (await db.execute(select(ExerciseItem))).scalars().all()

    try:
        plan_json = build_seven_day_plan(
            profile=profile,
            daily_calorie_target=snapshot.daily_calorie_target if snapshot else 2000,
            water_target_ml=snapshot.water_target_ml if snapshot else 2000,
            sleep_target_hours=snapshot.sleep_target_hours if snapshot else 7.5,
            foods=foods,
            exercises=exercises,
        )
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc))

    max_ver = (
        await db.execute(select(func.coalesce(func.max(Recommendation.version), 0)).where(Recommendation.user_id == user.id))
    ).scalar_one()

    explanation = explain_plan_text(plan_json) if profile.ai_consent else "Plan generated from your profile rules."

    rec = Recommendation(
        user_id=user.id,
        metric_snapshot_id=snapshot.id if snapshot else None,
        version=int(max_ver) + 1,
        status="draft",
        plan_json=plan_json,
        explanation=explanation,
    )
    db.add(rec)
    await db.commit()
    await db.refresh(rec)
    return rec


@router.get("/active", response_model=PlanResponse)
async def get_active_plan(user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    rec = (
        await db.execute(
            select(Recommendation).where(Recommendation.user_id == user.id, Recommendation.status == "active")
        )
    ).scalar_one_or_none()
    if rec is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No active plan found.")
    return rec


@router.post("/{plan_id}/activate", response_model=PlanResponse)
async def activate_plan(plan_id: str, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    rec = (
        await db.execute(select(Recommendation).where(Recommendation.id == plan_id, Recommendation.user_id == user.id))
    ).scalar_one_or_none()
    if rec is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Plan not found.")

    # Archive previous active plan(s) and activate this one atomically
    await db.execute(
        update(Recommendation)
        .where(Recommendation.user_id == user.id, Recommendation.status == "active")
        .values(status="archived")
    )
    rec.status = "active"
    rec.effective_from = date.today()
    await db.commit()
    await db.refresh(rec)
    return rec
