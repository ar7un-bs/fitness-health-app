from datetime import datetime
from decimal import Decimal
from typing import Any

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    JSON,
    Numeric,
    String,
    UniqueConstraint,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.connection import Base


class UserProfile(Base):
    __tablename__ = "user_profiles"
    __table_args__ = (
        UniqueConstraint("user_id", name="uq_user_profiles_user_id"),
        CheckConstraint("age IS NULL OR (age >= 13 AND age <= 125)", name="ck_profile_age_range"),
        CheckConstraint("height_cm IS NULL OR height_cm > 0", name="ck_profile_height_positive"),
        CheckConstraint("weight_kg IS NULL OR weight_kg > 0", name="ck_profile_weight_positive"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
    )
    age: Mapped[int | None] = mapped_column()
    gender: Mapped[str | None] = mapped_column(String(50))
    height_cm: Mapped[Decimal | None] = mapped_column(Numeric(6, 2))
    weight_kg: Mapped[Decimal | None] = mapped_column(Numeric(6, 2))
    activity_level: Mapped[str | None] = mapped_column(String(50))
    fitness_goal: Mapped[str | None] = mapped_column(String(100))
    food_preferences: Mapped[list[str] | None] = mapped_column(JSON)
    dietary_restrictions: Mapped[list[str] | None] = mapped_column(JSON)
    medical_conditions: Mapped[list[str] | None] = mapped_column(JSON)
    sleep_information: Mapped[dict[str, Any] | None] = mapped_column(JSON)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    user: Mapped["User"] = relationship(back_populates="profile")
