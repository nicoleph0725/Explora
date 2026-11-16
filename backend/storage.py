"""
Thin client for Supabase Storage.

The browser never sees the secret key: the backend asks Supabase for a
short-lived signed upload URL scoped to one object path, hands that URL to
the browser, and the browser PUTs the file straight to Supabase. File bytes
never pass through this server or the database.
"""
from dataclasses import dataclass
from typing import Iterable, Optional

import httpx

import config


class StorageError(Exception):
    """Supabase Storage is unreachable, misconfigured, or rejected a request."""


@dataclass(frozen=True)
class ObjectInfo:
    size: int
    content_type: str


def is_configured() -> bool:
    return bool(config.SUPABASE_URL and config.SUPABASE_KEY)


def _api(path: str) -> str:
    return f"{config.SUPABASE_URL}/storage/v1{path}"


def _headers() -> dict:
    return {"Authorization": f"Bearer {config.SUPABASE_KEY}", "apikey": config.SUPABASE_KEY}


def public_url(path: str) -> str:
    return _api(f"/object/public/{config.SUPABASE_BUCKET}/{path}")


def create_signed_upload_url(path: str) -> str:
    """Returns a URL the browser can PUT the file to (valid for ~2 hours, single object)."""
    try:
        res = httpx.post(
            _api(f"/object/upload/sign/{config.SUPABASE_BUCKET}/{path}"),
            headers=_headers(),
            json={},
            timeout=10,
        )
    except httpx.HTTPError as exc:
        raise StorageError(f"Could not reach storage: {exc}") from exc
    if res.status_code != 200:
        raise StorageError(f"Could not create upload URL ({res.status_code})")
    # Supabase returns a path relative to /storage/v1, including the ?token=...
    return _api(res.json()["url"])


def get_object_info(path: str) -> Optional[ObjectInfo]:
    """Size and content type of an uploaded object, or None if it does not exist."""
    try:
        res = httpx.get(_api(f"/object/info/{config.SUPABASE_BUCKET}/{path}"), headers=_headers(), timeout=10)
    except httpx.HTTPError as exc:
        raise StorageError(f"Could not reach storage: {exc}") from exc
    if res.status_code in (400, 404):
        return None
    if res.status_code != 200:
        raise StorageError(f"Could not read object info ({res.status_code})")
    data = res.json()
    return ObjectInfo(size=int(data.get("size") or 0), content_type=data.get("content_type") or "")


def delete_objects(paths: Iterable[Optional[str]]) -> None:
    """Best-effort delete; a failure leaves an orphaned file, not a broken journal."""
    prefixes = [p for p in paths if p]
    if not prefixes or not is_configured():
        return
    try:
        httpx.request(
            "DELETE",
            _api(f"/object/{config.SUPABASE_BUCKET}"),
            headers=_headers(),
            json={"prefixes": prefixes},
            timeout=10,
        )
    except httpx.HTTPError:
        pass
