from contextlib import contextmanager
from pathlib import Path
from tempfile import TemporaryDirectory
from collections.abc import Iterator

import boto3
from botocore.config import Config

from app.core.config import get_settings


def _r2_client():
    settings = get_settings()
    if not all((settings.r2_endpoint_url, settings.r2_access_key_id, settings.r2_secret_access_key)):
        raise RuntimeError("R2 storage requires an endpoint URL, access key ID, and secret access key.")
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
    if settings.storage_backend == "r2":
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
    try:
        target.relative_to(base)
    except ValueError:
        raise ValueError("Invalid object key path")
    target.parent.mkdir(parents=True, exist_ok=True)
    return target


@contextmanager
def materialize_object(object_key: str) -> Iterator[Path]:
    """Make an object available as a local path for the duration of processing."""
    settings = get_settings()
    if settings.storage_backend != "r2":
        yield get_local_file_path(object_key)
        return

    suffix = Path(object_key).suffix
    with TemporaryDirectory(prefix="fitness-media-") as temp_dir:
        local_path = Path(temp_dir) / f"asset{suffix}"
        _r2_client().download_file(settings.r2_bucket_name, object_key, str(local_path))
        yield local_path


def delete_object(object_key: str) -> None:
    settings = get_settings()
    if settings.storage_backend == "r2":
        client = _r2_client()
        client.delete_object(Bucket=settings.r2_bucket_name, Key=object_key)
        return

    path = get_local_file_path(object_key)
    if path.exists():
        path.unlink()
