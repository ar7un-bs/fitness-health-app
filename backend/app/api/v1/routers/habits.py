from datetime import date
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.db.models import HabitLog, User
from app.db.session import get_db
from app.schemas.all import HabitCreateRequest, HabitUpdateRequest

router = APIRouter(prefix="/habits", tags=["Habits"])


def _canonical_habit_value(kind: str, value: float, unit: str) -> tuple[float, str]:
    u = unit.strip().lower()
    if kind == "water":
        if u not in {"ml", "l"}:
            raise HTTPException(status_code=422, detail="Water unit must be 'ml' or 'l'.")
        return (round(value * 1000.0, 1) if u == "l" else round(value, 1)), "ml"
    if kind == "sleep":
        if u not in {"hours", "hr", "h", "min"}:
            raise HTTPException(status_code=422, detail="Sleep unit must be 'hours' or 'min'.")
        hours = round(value / 60.0, 2) if u == "min" else round(value, 2)
        if hours > 24.0:
            raise HTTPException(status_code=422, detail="Sleep duration cannot exceed 24 hours.")
        return hours, "hours"
    if kind == "weight":
        if u not in {"kg", "lbs", "lb"}:
            raise HTTPException(status_code=422, detail="Weight unit must be 'kg' or 'lbs'.")
        kg = round(value * 0.45359237, 2) if u in {"lbs", "lb"} else round(value, 2)
        return kg, "kg"
    raise HTTPException(status_code=422, detail="Unsupported habit kind.")


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_habit(
    payload: HabitCreateRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    existing = (
        await db.execute(
            select(HabitLog).where(HabitLog.user_id == user.id, HabitLog.request_id == payload.request_id)
        )
    ).scalar_one_or_none()
    if existing is not None:
        return existing

    val, canon_unit = _canonical_habit_value(payload.kind, payload.value, payload.unit)
    habit = HabitLog(
        user_id=user.id,
        kind=payload.kind,
        value=val,
        unit=canon_unit,
        local_date=payload.local_date,
        request_id=payload.request_id,
    )
    db.add(habit)
    await db.commit()
    await db.refresh(habit)
    return habit


@router.get("")
async def list_habits(
    date_param: date = Query(..., alias="date"),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    rows = (
        await db.execute(
            select(HabitLog)
            .where(HabitLog.user_id == user.id, HabitLog.local_date == date_param)
            .order_by(HabitLog.occurred_at.asc())
        )
    ).scalars().all()

    water_total_ml = round(sum(r.value for r in rows if r.kind == "water"), 1)
    sleep_hours = next((r.value for r in reversed(rows) if r.kind == "sleep"), None)
    weight_kg = next((r.value for r in reversed(rows) if r.kind == "weight"), None)

    return {
        "date": date_param.isoformat(),
        "water_total_ml": water_total_ml,
        "sleep_hours": sleep_hours,
        "weight_kg": weight_kg,
        "entries": rows,
    }


@router.patch("/{habit_id}")
async def update_habit(
    habit_id: str,
    payload: HabitUpdateRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    habit = (
        await db.execute(select(HabitLog).where(HabitLog.id == habit_id, HabitLog.user_id == user.id))
    ).scalar_one_or_none()
    if habit is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Habit entry not found.")

    val, canon_unit = _canonical_habit_value(habit.kind, payload.value, payload.unit or habit.unit)
    habit.value = val
    habit.unit = canon_unit
    await db.commit()
    await db.refresh(habit)
    return habit


@router.delete("/{habit_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_habit(habit_id: str, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    habit = (
        await db.execute(select(HabitLog).where(HabitLog.id == habit_id, HabitLog.user_id == user.id))
    ).scalar_one_or_none()
    if habit is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Habit entry not found.")
    await db.delete(habit)
    await db.commit()
    return None
