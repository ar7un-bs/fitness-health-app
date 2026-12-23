from pathlib import Path
import boto3
from botocore.config import Config

from app.core.config import get_settings


def _r2_client():
    settings = get_settings()
    return boto3.client(
        "s3",
        endpoint_url=settings.r2_endpoint_url,
        aws_access_key_id=settings.r2_access_key_id,
        aws_secret_access_key=settings.r2_secret_access_key,
        config=Config(signature_version="s3v4"),
        region_name="auto",
    )


def create_presigned_upload(object_key: str, content_type: str, expires_in: int = 900) -> dict:
    """Return upload URL and method for either Cloudflare R2 or local dev endpoint."""
    settings = get_settings()
    if settings.storage_backend == "r2" and settings.r2_endpoint_url:
        client = _r2_client()
        url = client.generate_presigned_url(
            "put_object",
            Params={
                "Bucket": settings.r2_bucket_name,
                "Key": object_key,
                "ContentType": content_type,
            },
            ExpiresIn=expires_in,
        )
        return {"upload_url": url, "method": "PUT", "backend": "r2"}

    # Local dev upload endpoint handled by FastAPI
    return {
        "upload_url": f"/api/v1/media/local-upload/{object_key}",
        "method": "PUT",
        "backend": "local",
    }


def get_local_file_path(object_key: str) -> Path:
    settings = get_settings()
    base = Path(settings.local_storage_dir).resolve()
    target = (base / object_key).resolve()
    if not str(target).startswith(str(base)):
        raise ValueError("Invalid object key path")
    target.parent.mkdir(parents=True, exist_ok=True)
    return target


def delete_object(object_key: str) -> None:
    settings = get_settings()
    if settings.storage_backend == "r2" and settings.r2_endpoint_url:
        client = _r2_client()
        client.delete_object(Bucket=settings.r2_bucket_name, Key=object_key)
        return

    path = get_local_file_path(object_key)
    if path.exists():
        path.unlink()
