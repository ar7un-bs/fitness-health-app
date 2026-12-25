from pathlib import Path
from types import SimpleNamespace

import pytest

from app.services import storage


def test_local_storage_rejects_paths_outside_storage_root(tmp_path, monkeypatch):
    storage_root = tmp_path / "media"
    monkeypatch.setattr(
        storage,
        "get_settings",
        lambda: SimpleNamespace(local_storage_dir=str(storage_root), storage_backend="local"),
    )

    with pytest.raises(ValueError, match="Invalid object key path"):
        storage.get_local_file_path("../outside.jpg")


def test_r2_object_is_materialized_temporarily(monkeypatch):
    class FakeR2Client:
        def download_file(self, bucket, object_key, filename):
            Path(filename).write_bytes(b"image-bytes")

    monkeypatch.setattr(
        storage,
        "get_settings",
        lambda: SimpleNamespace(storage_backend="r2", r2_bucket_name="fitness-media"),
    )
    monkeypatch.setattr(storage, "_r2_client", lambda: FakeR2Client())

    with storage.materialize_object("user/meal_photo/image.jpg") as local_path:
        assert local_path.suffix == ".jpg"
        assert local_path.read_bytes() == b"image-bytes"

    assert not local_path.exists()
