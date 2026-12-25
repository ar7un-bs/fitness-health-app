import asyncio
import logging
from datetime import datetime, timezone
from sqlalchemy import select

from app.db.models import AnalysisJob, MediaAsset
from app.db.session import AsyncSessionLocal
from app.services.gemini_adapter import analyze_meal_file
from app.services.pose_service import analyze_pose_video
from app.services.storage import delete_object, materialize_object

logger = logging.getLogger(__name__)


async def process_one_job() -> bool:
    """Claim and process a single queued analysis job, returning True if a job was processed."""
    async with AsyncSessionLocal() as db:
        job = (
            await db.execute(
                select(AnalysisJob).where(AnalysisJob.status == "queued").order_by(AnalysisJob.created_at.asc()).limit(1)
            )
        ).scalar_one_or_none()
        if job is None:
            return False

        job.status = "processing"
        job.attempts += 1
        await db.commit()

        asset = (await db.execute(select(MediaAsset).where(MediaAsset.id == job.asset_id))).scalar_one_or_none()
        if asset is None or asset.deleted_at is not None:
            job.status = "failed"
            job.error_code = "asset_missing"
            job.error_message = "Associated media asset no longer exists."
            await db.commit()
            return True

        try:
            with materialize_object(asset.object_key) as file_path:
                if job.kind == "food":
                    res = analyze_meal_file(file_path, mime_type=asset.content_type)
                    job.status = "completed" if res.get("status") != "failed" else "failed"
                    job.result_json = res
                elif job.kind == "posture":
                    res = analyze_pose_video(file_path, exercise_name=job.exercise_name or "squat")
                    job.status = "unable_to_assess" if res.get("status") == "unable_to_assess" else "completed"
                    job.result_json = res
                else:
                    job.status = "failed"
                    job.error_code = "unsupported_job_kind"
        except Exception as exc:
            logger.exception("Analysis job %s failed", job.id)
            job.status = "failed"
            job.error_code = "worker_exception"
            job.error_message = str(exc)

        await db.commit()
        return True


async def cleanup_expired_media() -> None:
    """Delete expired raw media objects after their configured TTL (24h)."""
    now = datetime.now(timezone.utc)
    async with AsyncSessionLocal() as db:
        expired = (
            await db.execute(
                select(MediaAsset).where(MediaAsset.deleted_at.is_(None), MediaAsset.expires_at <= now)
            )
        ).scalars().all()
        for asset in expired:
            try:
                delete_object(asset.object_key)
            except Exception:
                logger.exception("Could not delete expired media asset %s", asset.id)
                continue
            asset.deleted_at = now
        if expired:
            await db.commit()


async def run_worker_loop() -> None:
    tick = 0
    while True:
        processed = await process_one_job()
        tick += 1
        if tick % 30 == 0:
            await cleanup_expired_media()
        if not processed:
            await asyncio.sleep(2.0)


if __name__ == "__main__":
    asyncio.run(run_worker_loop())
