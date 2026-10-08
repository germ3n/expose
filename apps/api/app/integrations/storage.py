"""File storage behind an interface. Local disk for dev, GCS for prod (bucket is private)."""
import re
import shutil
from abc import ABC, abstractmethod
from pathlib import Path


class Storage(ABC):
    @abstractmethod
    def put(self, key: str, data: bytes, content_type: str) -> None: ...

    @abstractmethod
    def get(self, key: str) -> bytes: ...

    @abstractmethod
    def delete(self, key: str) -> None: ...

    @abstractmethod
    def delete_prefix(self, prefix: str) -> None: ...

    @abstractmethod
    def exists(self, key: str) -> bool: ...


_SAFE_KEY = re.compile(r"^[A-Za-z0-9._/-]+$")


class LocalStorage(Storage):
    def __init__(self, base_dir: str):
        self.base = Path(base_dir).resolve()
        self.base.mkdir(parents=True, exist_ok=True)

    def _path(self, key: str) -> Path:
        if not _SAFE_KEY.match(key) or ".." in key.split("/"):
            raise ValueError("invalid storage key")
        p = (self.base / key).resolve()
        if self.base not in p.parents:
            raise ValueError("invalid storage key")
        return p

    def put(self, key: str, data: bytes, content_type: str) -> None:
        p = self._path(key)
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_bytes(data)

    def get(self, key: str) -> bytes:
        return self._path(key).read_bytes()

    def delete(self, key: str) -> None:
        self._path(key).unlink(missing_ok=True)

    def delete_prefix(self, prefix: str) -> None:
        p = self._path(prefix.rstrip("/"))
        if p.is_dir():
            shutil.rmtree(p, ignore_errors=True)

    def exists(self, key: str) -> bool:
        return self._path(key).is_file()


class GcsStorage(Storage):
    """Google Cloud Storage (needs the `gcp` extra; credentials via ADC, i.e. the Cloud Run service account)."""

    def __init__(self, bucket: str):
        from google.cloud import storage  # type: ignore[import-not-found]

        if not bucket:
            raise RuntimeError("STORAGE_BACKEND=gcs needs GCS_BUCKET")
        self._bucket = storage.Client().bucket(bucket)

    @staticmethod
    def _key(key: str) -> str:
        if not _SAFE_KEY.match(key) or ".." in key.split("/"):
            raise ValueError("invalid storage key")
        return key

    def put(self, key: str, data: bytes, content_type: str) -> None:
        self._bucket.blob(self._key(key)).upload_from_string(data, content_type=content_type)

    def get(self, key: str) -> bytes:
        return self._bucket.blob(self._key(key)).download_as_bytes()

    def delete(self, key: str) -> None:
        from google.api_core.exceptions import NotFound  # type: ignore[import-not-found]

        try:
            self._bucket.blob(self._key(key)).delete()
        except NotFound:
            pass

    def delete_prefix(self, prefix: str) -> None:
        # trailing slash: "users/1" must not match "users/10/..." (same semantics as LocalStorage)
        for blob in list(self._bucket.list_blobs(prefix=self._key(prefix.rstrip("/")) + "/")):
            blob.delete()

    def exists(self, key: str) -> bool:
        return self._bucket.blob(self._key(key)).exists()
