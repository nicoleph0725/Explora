"""Simple in-memory rate limiting for the auth endpoints.

Fixed window per key, kept in this process's memory. That's enough for a single
backend instance; with several instances each one would count separately.
"""
import time
from collections import defaultdict
from threading import Lock

from fastapi import HTTPException, Request, status

_hits: dict[str, list[float]] = defaultdict(list)
_lock = Lock()


def client_ip(request: Request) -> str:
    return request.client.host if request.client else "unknown"


def check_rate_limit(key: str, limit: int, window_seconds: int = 60) -> None:
    """Raise 429 if `key` has been seen `limit` times in the last `window_seconds`."""
    now = time.monotonic()
    with _lock:
        recent = [t for t in _hits[key] if now - t < window_seconds]
        if len(recent) >= limit:
            _hits[key] = recent
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Too many attempts. Please wait a minute and try again.",
            )
        recent.append(now)
        _hits[key] = recent


def reset() -> None:
    """Clear all counters (used by tests)."""
    with _lock:
        _hits.clear()
