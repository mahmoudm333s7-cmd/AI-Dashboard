"""Read-only YouTube Data API v3 client for public channel data."""
from __future__ import annotations

import json
import re
import time
from datetime import datetime, timedelta
from typing import Any
from zoneinfo import ZoneInfo

from redis.asyncio import Redis
from redis.exceptions import RedisError
from urllib.parse import urlparse

import httpx
from fastapi import HTTPException

from app.core.config import settings

API_BASE = "https://www.googleapis.com/youtube/v3"
HANDLE_RE = re.compile(r"^@?[A-Za-z0-9._-]{3,30}$")
CHANNEL_ID_RE = re.compile(r"^UC[A-Za-z0-9_-]{22}$")
_CACHE: dict[str, tuple[float, Any]] = {}


async def _cache_get(key: str) -> Any | None:
    ttl = max(30, min(int(settings.YOUTUBE_CACHE_TTL_SECONDS), 3600))
    try:
        client = Redis.from_url(settings.REDIS_URL, decode_responses=True, socket_timeout=1, socket_connect_timeout=1)
        try:
            cached = await client.get(f"nexttake:youtube:cache:{key}")
            if cached is not None:
                return json.loads(cached)
        finally:
            await client.aclose()
    except (RedisError, ValueError):
        if settings.APP_ENV.lower() == "production":
            raise HTTPException(status_code=503, detail="Shared YouTube cache is unavailable. Please retry shortly.")
    item = _CACHE.get(key)
    if not item:
        return None
    expires, value = item
    if expires <= time.monotonic():
        _CACHE.pop(key, None)
        return None
    return value


async def _cache_set(key: str, value: Any) -> None:
    ttl = max(30, min(int(settings.YOUTUBE_CACHE_TTL_SECONDS), 3600))
    try:
        client = Redis.from_url(settings.REDIS_URL, decode_responses=True, socket_timeout=1, socket_connect_timeout=1)
        try:
            await client.setex(f"nexttake:youtube:cache:{key}", ttl, json.dumps(value, separators=(",", ":")))
        finally:
            await client.aclose()
    except (RedisError, TypeError, ValueError):
        if settings.APP_ENV.lower() == "production":
            raise HTTPException(status_code=503, detail="Shared YouTube cache is unavailable. Please retry shortly.")
        _CACHE[key] = (time.monotonic() + ttl, value)


async def _consume_project_quota(method: str) -> None:
    """Conservatively cap this project's daily YouTube Data API units across replicas."""
    budget = max(100, int(settings.YOUTUBE_DAILY_QUOTA_BUDGET))
    cost = 100 if method == "search" else 1
    now = datetime.now(ZoneInfo("America/Los_Angeles"))
    reset = (now + timedelta(days=1)).replace(hour=0, minute=0, second=0, microsecond=0)
    ttl = max(60, int((reset - now).total_seconds()) + 60)
    key = f"nexttake:youtube:quota:{now.date().isoformat()}"
    try:
        client = Redis.from_url(settings.REDIS_URL, decode_responses=True, socket_timeout=1, socket_connect_timeout=1)
        try:
            async with client.pipeline(transaction=True) as pipe:
                pipe.incrby(key, cost)
                pipe.expire(key, ttl)
                count, _ = await pipe.execute()
        finally:
            await client.aclose()
    except RedisError as exc:
        if settings.APP_ENV.lower() == "production":
            raise HTTPException(status_code=503, detail="YouTube quota protection is unavailable. Please retry shortly.") from exc
        return
    if int(count) > budget:
        raise HTTPException(
            status_code=429,
            detail="NextTake has reached its configured daily YouTube API safety budget. Please retry after the quota reset.",
            headers={"Retry-After": str(ttl)},
        )

