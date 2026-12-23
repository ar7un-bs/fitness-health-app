from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import bearer_scheme, get_current_user
from app.core.security import (
    create_access_token,
    decode_access_token,
    hash_password,
    new_uuid_str,
    verify_password,
)
from app.db.models import AuthSession, User, UserProfile
from app.db.session import get_db
from app.schemas.all import AuthResponse, LoginRequest, RegisterRequest

router = APIRouter(prefix="/auth", tags=["Auth"])


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
async def register(payload: RegisterRequest, db: AsyncSession = Depends(get_db)):
    if not payload.accepted_privacy_notice or not payload.accepted_wellness_disclaimer:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Privacy notice and wellness disclaimer must be accepted.",
        )

    existing = (await db.execute(select(User).where(User.email == payload.email.lower()))).scalar_one_or_none()
    if existing is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="An account with this email already exists.")

    user = User(
        email=payload.email.lower(),
        password_hash=hash_password(payload.password),
        full_name=payload.full_name.strip(),
    )
    db.add(user)
    await db.flush()

    jti = new_uuid_str()
    token, expires_at = create_access_token(user.id, jti)
    db.add(AuthSession(user_id=user.id, token_jti=jti, expires_at=expires_at))
    await db.commit()

    return AuthResponse(
        user_id=user.id,
        email=user.email,
        full_name=user.full_name,
        access_token=token,
        expires_at=expires_at,
        has_profile=False,
    )


@router.post("/login", response_model=AuthResponse)
async def login(payload: LoginRequest, db: AsyncSession = Depends(get_db)):
    user = (await db.execute(select(User).where(User.email == payload.email.lower()))).scalar_one_or_none()
    if user is None or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password.")

    profile = (await db.execute(select(UserProfile).where(UserProfile.user_id == user.id))).scalar_one_or_none()
    jti = new_uuid_str()
    token, expires_at = create_access_token(user.id, jti)
    db.add(AuthSession(user_id=user.id, token_jti=jti, expires_at=expires_at))
    await db.commit()

    return AuthResponse(
        user_id=user.id,
        email=user.email,
        full_name=user.full_name,
        access_token=token,
        expires_at=expires_at,
        has_profile=profile is not None,
    )


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
async def logout(
    user: User = Depends(get_current_user),
    creds: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: AsyncSession = Depends(get_db),
):
    if creds:
        payload = decode_access_token(creds.credentials) or {}
        jti = payload.get("jti")
        if jti:
            session_row = (
                await db.execute(select(AuthSession).where(AuthSession.token_jti == jti, AuthSession.user_id == user.id))
            ).scalar_one_or_none()
            if session_row and session_row.revoked_at is None:
                session_row.revoked_at = datetime.now(timezone.utc)
                await db.commit()
    return None


@router.post("/forgot-password")
async def forgot_password(email: str):
    """Safe password-reset request endpoint (does not leak whether email exists)."""
    return {
        "status": "accepted",
        "message": "If an account exists for that email, a password reset link will be sent once email delivery (SMTP) is configured.",
    }
