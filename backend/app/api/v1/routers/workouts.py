from datetime import date
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.api.deps import get_current_user
from app.db.models import ExerciseItem, Recommendation, User, WorkoutSession, WorkoutSet
from app.db.session import get_db
from app.schemas.all import WorkoutSessionCreateRequest

router = APIRouter(tags=["Workouts"])


@router.get("/exercises")
async def list_exercises(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    rows = (await db.execute(select(ExerciseItem))).scalars().all()
    return [
        {
            "id": ex.id,
            "name": ex.name,
            "difficulty": ex.difficulty,
            "required_equipment": ex.required_equipment,
            "muscle_group": ex.muscle_group,
            "instructions": ex.instructions,
            "substitutions": ex.substitutions,
            "pose_rule_id": ex.pose_rule_id,
        }
        for ex in rows
    ]


@router.get("/workouts/today")
async def get_today_workout(user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    plan = (
        await db.execute(
            select(Recommendation).where(Recommendation.user_id == user.id, Recommendation.status == "active")
        )
    ).scalar_one_or_none()
    if plan is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No active plan found.")

    weekday_idx = date.today().weekday()
    days = (plan.plan_json or {}).get("days", [])
    today_plan = next((d for d in days if d.get("day_index") == weekday_idx), None)
    if today_plan is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Today's schedule not found.")

    return {
        "plan_id": plan.id,
        "date": date.today().isoformat(),
        "day_name": today_plan.get("day_name"),
        "is_rest_day": today_plan.get("is_rest_day", False),
        "exercises": today_plan.get("workout", []),
    }


@router.post("/workout-sessions", status_code=status.HTTP_201_CREATED)
async def create_workout_session(
    payload: WorkoutSessionCreateRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    existing = (
        await db.execute(
            select(WorkoutSession)
            .options(selectinload(WorkoutSession.sets))
            .where(WorkoutSession.user_id == user.id, WorkoutSession.request_id == payload.request_id)
        )
    ).scalar_one_or_none()
    if existing is not None:
        return {"id": existing.id, "status": existing.status, "sets_count": len(existing.sets)}

    session_obj = WorkoutSession(
        user_id=user.id,
        plan_id=payload.plan_id,
        log_date=payload.log_date,
        status=payload.status,
        request_id=payload.request_id,
        notes=payload.notes,
        sets=[WorkoutSet(**s.model_dump()) for s in payload.sets],
    )
    db.add(session_obj)
    await db.commit()
    await db.refresh(session_obj, attribute_names=["sets"])
    return {"id": session_obj.id, "status": session_obj.status, "sets_count": len(session_obj.sets)}


@router.get("/workout-sessions")
async def list_workout_sessions(
    log_date: date | None = None,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    target_date = log_date or date.today()
    rows = (
        await db.execute(
            select(WorkoutSession)
            .options(selectinload(WorkoutSession.sets))
            .where(WorkoutSession.user_id == user.id, WorkoutSession.log_date == target_date)
            .order_by(WorkoutSession.created_at.desc())
        )
    ).scalars().all()
    return [
        {
            "id": s.id,
            "plan_id": s.plan_id,
            "log_date": s.log_date.isoformat(),
            "status": s.status,
            "notes": s.notes,
            "sets": [
                {
                    "id": st.id,
                    "exercise_id": st.exercise_id,
                    "exercise_name": st.exercise_name,
                    "set_number": st.set_number,
                    "reps": st.reps,
                    "duration_sec": st.duration_sec,
                    "effort": st.effort,
                    "skipped": st.skipped,
                }
                for st in s.sets
            ],
        }
        for s in rows
    ]


@router.patch("/workout-sessions/{session_id}")
async def update_workout_session(
    session_id: str,
    status_value: str,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    session_obj = (
        await db.execute(
            select(WorkoutSession).where(WorkoutSession.id == session_id, WorkoutSession.user_id == user.id)
        )
    ).scalar_one_or_none()
    if session_obj is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workout session not found.")
    if status_value not in {"in_progress", "completed", "partial", "discarded"}:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Invalid workout session status.")
    session_obj.status = status_value
    await db.commit()
    return {"id": session_obj.id, "status": session_obj.status}
