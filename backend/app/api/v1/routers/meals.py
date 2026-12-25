from datetime import date
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.api.deps import get_current_user
from app.db.models import FoodItem, MealLog, MealLogItem, User
from app.db.session import get_db
from app.schemas.all import MealCreateRequest, MealItemInput, MealUpdateRequest

router = APIRouter(tags=["Foods & Meals"])


async def _resolve_meal_item(item: MealItemInput, db: AsyncSession) -> MealLogItem:
    if item.food_id:
        food = (await db.execute(select(FoodItem).where(FoodItem.id == item.food_id))).scalar_one_or_none()
        if food is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Food ID {item.food_id} not found.")
        factor = item.amount / max(1.0, food.reference_grams)
        return MealLogItem(
            food_id=food.id,
            name=food.name,
            amount=item.amount,
            unit=item.unit,
            calories=round(food.calories_per_ref * factor, 1),
            protein_g=round(food.protein_g * factor, 1),
            carbs_g=round(food.carbs_g * factor, 1),
            fats_g=round(food.fats_g * factor, 1),
            source=item.source,
        )

    if item.calories is None:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Custom item '{item.name}' must provide calories.",
        )

    return MealLogItem(
        food_id=None,
        name=item.name,
        amount=item.amount,
        unit=item.unit,
        calories=round(item.calories, 1),
        protein_g=round(item.protein_g or 0.0, 1),
        carbs_g=round(item.carbs_g or 0.0, 1),
        fats_g=round(item.fats_g or 0.0, 1),
        source="user-provided" if item.source == "curated" else item.source,
    )


def _serialize_meal(meal: MealLog) -> dict:
    return {
        "id": meal.id,
        "log_date": meal.log_date.isoformat(),
        "meal_type": meal.meal_type,
        "total_calories": meal.total_calories,
        "macros": meal.macros,
        "confirmed": meal.confirmed,
        "items": [
            {
                "id": it.id,
                "food_id": it.food_id,
                "name": it.name,
                "amount": it.amount,
                "unit": it.unit,
                "calories": it.calories,
                "protein_g": it.protein_g,
                "carbs_g": it.carbs_g,
                "fats_g": it.fats_g,
                "source": it.source,
            }
            for it in meal.items
        ],
    }


@router.get("/foods")
async def search_foods(
    search: str = Query(default="", max_length=80),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    stmt = select(FoodItem)
    if search.strip():
        stmt = stmt.where(FoodItem.name.ilike(f"%{search.strip()}%"))
    foods = (await db.execute(stmt.limit(30))).scalars().all()
    return [
        {
            "id": f.id,
            "name": f.name,
            "source": f.source,
            "reference_grams": f.reference_grams,
            "calories_per_ref": f.calories_per_ref,
            "protein_g": f.protein_g,
            "carbs_g": f.carbs_g,
            "fats_g": f.fats_g,
            "diet_tags": f.diet_tags,
            "allergen_tags": f.allergen_tags,
        }
        for f in foods
    ]


@router.post("/meals", status_code=status.HTTP_201_CREATED)
async def create_meal(
    payload: MealCreateRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    # Idempotency check
    existing = (
        await db.execute(
            select(MealLog)
            .options(selectinload(MealLog.items))
            .where(MealLog.user_id == user.id, MealLog.request_id == payload.request_id)
        )
    ).scalar_one_or_none()
    if existing is not None:
        return _serialize_meal(existing)

    resolved_items = [await _resolve_meal_item(it, db) for it in payload.items]
    total_cal = round(sum(i.calories for i in resolved_items), 1)
    macros = {
        "protein_g": round(sum(i.protein_g for i in resolved_items), 1),
        "carbs_g": round(sum(i.carbs_g for i in resolved_items), 1),
        "fats_g": round(sum(i.fats_g for i in resolved_items), 1),
    }

    meal = MealLog(
        user_id=user.id,
        log_date=payload.log_date,
        meal_type=payload.meal_type,
        request_id=payload.request_id,
        total_calories=total_cal,
        macros=macros,
        confirmed=True,
        items=resolved_items,
    )
    db.add(meal)
    await db.commit()
    await db.refresh(meal, attribute_names=["items"])
    return _serialize_meal(meal)


@router.get("/meals")
async def list_meals(
    date_param: date = Query(default_factory=date.today, alias="date"),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    meals = (
        await db.execute(
            select(MealLog)
            .options(selectinload(MealLog.items))
            .where(MealLog.user_id == user.id, MealLog.log_date == date_param)
            .order_by(MealLog.created_at.asc())
        )
    ).scalars().all()
    daily_calories = round(sum(m.total_calories for m in meals), 1)
    return {
        "date": date_param.isoformat(),
        "daily_calories": daily_calories,
        "meals": [_serialize_meal(m) for m in meals],
    }


@router.patch("/meals/{meal_id}")
async def update_meal(
    meal_id: str,
    payload: MealUpdateRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    meal = (
        await db.execute(
            select(MealLog).options(selectinload(MealLog.items)).where(MealLog.id == meal_id, MealLog.user_id == user.id)
        )
    ).scalar_one_or_none()
    if meal is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Meal not found.")

    if payload.meal_type is not None:
        meal.meal_type = payload.meal_type

    if payload.items is not None:
        meal.items.clear()
        new_items = [await _resolve_meal_item(it, db) for it in payload.items]
        meal.items.extend(new_items)
        meal.total_calories = round(sum(i.calories for i in new_items), 1)
        meal.macros = {
            "protein_g": round(sum(i.protein_g for i in new_items), 1),
            "carbs_g": round(sum(i.carbs_g for i in new_items), 1),
            "fats_g": round(sum(i.fats_g for i in new_items), 1),
        }

    await db.commit()
    await db.refresh(meal, attribute_names=["items"])
    return _serialize_meal(meal)


@router.delete("/meals/{meal_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_meal(meal_id: str, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    meal = (await db.execute(select(MealLog).where(MealLog.id == meal_id, MealLog.user_id == user.id))).scalar_one_or_none()
    if meal is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Meal not found.")
    await db.delete(meal)
    await db.commit()
    return None
