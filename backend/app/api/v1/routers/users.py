from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.core.config import get_settings
from app.db.models import AuthSession, MediaAsset, MetricSnapshot, User, UserProfile
from app.db.session import get_db
from app.schemas.all import MetricsSummaryResponse, ProfileUpsertRequest
from app.services.metrics import compute_health_metrics
from app.services.storage import delete_object

router = APIRouter(tags=["Users & Metrics"])


@router.get("/users/me")
async def get_me(user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    profile = (await db.execute(select(UserProfile).where(UserProfile.user_id == user.id))).scalar_one_or_none()
    return {
        "user_id": user.id,
        "email": user.email,
        "full_name": user.full_name,
        "has_profile": profile is not None,
        "profile": {
            "age": profile.age,
            "gender": profile.gender,
            "height_cm": profile.height_cm,
            "weight_kg": profile.weight_kg,
            "activity_level": profile.activity_level,
            "goal_type": profile.goal_type,
            "workout_level": profile.workout_level,
            "dietary_prefs": profile.dietary_prefs,
            "restrictions": profile.restrictions,
            "equipment": profile.equipment,
            "available_days": profile.available_days,
            "timezone": profile.timezone,
            "unit_preference": profile.unit_preference,
            "ai_consent": profile.ai_consent,
            "is_eligible": profile.is_eligible,
            "safety_flags": profile.safety_flags,
        }
        if profile
        else None,
    }


@router.put("/users/profile", response_model=MetricsSummaryResponse)
async def upsert_profile(
    payload: ProfileUpsertRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    settings = get_settings()
    metrics = compute_health_metrics(
        age=payload.age,
        gender=payload.gender,
        height_cm=payload.height_cm,
        weight_kg=payload.weight_kg,
        activity_level=payload.activity_level,
        goal_type=payload.goal_type,
        safety_flags=payload.safety_flags,
    )

    profile = (await db.execute(select(UserProfile).where(UserProfile.user_id == user.id))).scalar_one_or_none()
    if profile is None:
        profile = UserProfile(user_id=user.id, **payload.model_dump(), is_eligible=metrics.is_eligible)
        db.add(profile)
    else:
        for k, v in payload.model_dump().items():
            setattr(profile, k, v)
        profile.is_eligible = metrics.is_eligible

    snapshot = MetricSnapshot(
        user_id=user.id,
        bmi=metrics.bmi,
        bmr=metrics.bmr,
        tdee=metrics.tdee,
        daily_calorie_target=metrics.daily_calorie_target,
        macro_targets=metrics.macro_targets,
        water_target_ml=metrics.water_target_ml,
        sleep_target_hours=metrics.sleep_target_hours,
        rule_version=settings.rule_version,
    )
    db.add(snapshot)
    await db.commit()

    return MetricsSummaryResponse(
        is_eligible=metrics.is_eligible,
        bmi=metrics.bmi,
        bmr=metrics.bmr,
        tdee=metrics.tdee,
        daily_calorie_target=metrics.daily_calorie_target,
        macro_targets=metrics.macro_targets,
        water_target_ml=metrics.water_target_ml,
        sleep_target_hours=metrics.sleep_target_hours,
        rule_version=settings.rule_version,
        note=metrics.note,
    )


@router.get("/metrics/summary", response_model=MetricsSummaryResponse)
async def get_metrics_summary(user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    snapshot = (
        await db.execute(
            select(MetricSnapshot).where(MetricSnapshot.user_id == user.id).order_by(MetricSnapshot.recorded_at.desc()).limit(1)
        )
    ).scalar_one_or_none()
    profile = (await db.execute(select(UserProfile).where(UserProfile.user_id == user.id))).scalar_one_or_none()

    if snapshot is None or profile is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Complete your profile to view metrics.")

    return MetricsSummaryResponse(
        is_eligible=profile.is_eligible,
        bmi=snapshot.bmi,
        bmr=snapshot.bmr,
        tdee=snapshot.tdee,
        daily_calorie_target=snapshot.daily_calorie_target,
        macro_targets=snapshot.macro_targets,
        water_target_ml=snapshot.water_target_ml,
        sleep_target_hours=snapshot.sleep_target_hours,
        rule_version=snapshot.rule_version,
        note="Estimated targets for general wellness only, not a medical diagnosis.",
    )


@router.delete("/users/me", status_code=status.HTTP_204_NO_CONTENT)
async def delete_account(user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    # Clean up stored media objects
    assets = (await db.execute(select(MediaAsset).where(MediaAsset.user_id == user.id))).scalars().all()
    for asset in assets:
        try:
            delete_object(asset.object_key)
        except Exception:
            pass

    # Revoke sessions and delete user (cascades linked records)
    await db.execute(update(AuthSession).where(AuthSession.user_id == user.id).values(revoked_at=user.created_at))
    await db.delete(user)
    await db.commit()
    return None
