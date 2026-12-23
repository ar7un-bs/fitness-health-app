from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.core.config import get_settings
from app.core.security import new_uuid_str
from app.db.models import AnalysisJob, MediaAsset, User, UserProfile
from app.db.session import get_db
from app.schemas.all import AnalysisJobCreateRequest, UploadUrlRequest
from app.services.storage import create_presigned_upload, delete_object, get_local_file_path

router = APIRouter(tags=["Media & Analysis"])


@router.post("/media/upload-url")
async def request_upload_url(
    payload: UploadUrlRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    profile = (await db.execute(select(UserProfile).where(UserProfile.user_id == user.id))).scalar_one_or_none()
    if profile and not profile.ai_consent:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="AI media processing consent is withdrawn. Enable it in Settings or use manual logging.",
        )

    settings = get_settings()
    ext = "mp4" if payload.kind == "workout_video" else "jpg"
    object_key = f"{user.id}/{payload.kind}/{new_uuid_str()}.{ext}"
    expires_at = datetime.now(timezone.utc) + timedelta(hours=settings.media_ttl_hours)

    asset = MediaAsset(
        user_id=user.id,
        kind=payload.kind,
        object_key=object_key,
        content_type=payload.content_type,
        expires_at=expires_at,
    )
    db.add(asset)
    await db.commit()
    await db.refresh(asset)

    signed = create_presigned_upload(object_key, payload.content_type)
    return {"asset_id": asset.id, "object_key": object_key, "expires_at": expires_at, **signed}


@router.put("/media/local-upload/{object_key:path}", status_code=status.HTTP_200_OK)
async def local_upload_media(
    object_key: str,
    request: Request,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    asset = (
        await db.execute(select(MediaAsset).where(MediaAsset.object_key == object_key, MediaAsset.user_id == user.id))
    ).scalar_one_or_none()
    if asset is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Media asset not found.")

    body = await request.body()
    if not body:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Empty media payload.")
    dest = get_local_file_path(object_key)
    dest.write_bytes(body)
    return {"status": "uploaded", "asset_id": asset.id, "bytes": len(body)}


@router.post("/analysis/jobs", status_code=status.HTTP_202_ACCEPTED)
async def create_analysis_job(
    payload: AnalysisJobCreateRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    asset = (
        await db.execute(
            select(MediaAsset).where(
                MediaAsset.id == payload.asset_id,
                MediaAsset.user_id == user.id,
                MediaAsset.deleted_at.is_(None),
            )
        )
    ).scalar_one_or_none()
    if asset is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Media asset not found.")

    if payload.kind == "posture" and payload.exercise_name not in {"squat", "pushup"}:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Posture analysis currently supports only 'squat' and 'pushup'.",
        )

    settings = get_settings()
    job = AnalysisJob(
        user_id=user.id,
        asset_id=asset.id,
        kind=payload.kind,
        exercise_name=payload.exercise_name,
        status="queued",
        model_rule_version=settings.rule_version,
    )
    db.add(job)
    await db.commit()
    await db.refresh(job)
    return {"job_id": job.id, "status": job.status}


@router.get("/analysis/jobs/{job_id}")
async def get_analysis_job(
    job_id: str,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    job = (
        await db.execute(select(AnalysisJob).where(AnalysisJob.id == job_id, AnalysisJob.user_id == user.id))
    ).scalar_one_or_none()
    if job is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Analysis job not found.")

    return {
        "job_id": job.id,
        "kind": job.kind,
        "exercise_name": job.exercise_name,
        "status": job.status,
        "attempts": job.attempts,
        "result": job.result_json,
        "error_code": job.error_code,
        "error_message": job.error_message,
        "model_rule_version": job.model_rule_version,
        "updated_at": job.updated_at,
    }


@router.delete("/media/{asset_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_media_asset(
    asset_id: str,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    asset = (
        await db.execute(select(MediaAsset).where(MediaAsset.id == asset_id, MediaAsset.user_id == user.id))
    ).scalar_one_or_none()
    if asset is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Media asset not found.")

    try:
        delete_object(asset.object_key)
    except Exception:
        pass
    asset.deleted_at = datetime.now(timezone.utc)
    await db.commit()
    return None
