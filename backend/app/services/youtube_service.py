"""Read-only YouTube Data API v3 client for public channel data."""
from __future__ import annotations

import json
import re
import time
from datetime import datetime, timedelta
from typing import Any
from urllib.parse import urlparse
from zoneinfo import ZoneInfo

from redis.asyncio import Redis
from redis.exceptions import RedisError

import httpx
from fastapi import HTTPException

from app.core.config import settings

API_BASE = "https://www.googleapis.com/youtube/v3"
HANDLE_RE = re.compile(r"^@?[A-Za-z0-9._-]{3,30}$")
CHANNEL_ID_RE = re.compile(r"^UC[A-Za-z0-9_-]{22}$")
_CACHE: dict[str, tuple[float, Any]] = {}


async def _cache_get(key: str) -> Any | None:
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


async def consume_youtube_data_api_quota(method: str) -> None:
    """Conservatively cap this project's daily YouTube Data API units across replicas."""
    budget = max(1, int(settings.YOUTUBE_DAILY_QUOTA_BUDGET))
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


def validate_channel_identifier(value: str) -> tuple[str, str]:
    identifier = value.strip()
    if "://" in identifier:
        parsed = urlparse(identifier)
        if parsed.scheme not in {"http", "https"} or parsed.netloc.lower() not in {
            "youtube.com", "www.youtube.com", "m.youtube.com"
        }:
            raise HTTPException(status_code=422, detail="Enter a YouTube channel URL, ID, or handle.")
        parts = [part for part in parsed.path.split("/") if part]
        if len(parts) == 2 and parts[0] == "channel":
            identifier = parts[1]
        elif parts and parts[0].startswith("@"):
            identifier = parts[0]
        else:
            raise HTTPException(status_code=422, detail="Use a channel URL containing /@handle or /channel/CHANNEL_ID.")

    if CHANNEL_ID_RE.fullmatch(identifier):
        return "id", identifier
    if HANDLE_RE.fullmatch(identifier):
        return "forHandle", identifier.lstrip("@")
    raise HTTPException(status_code=422, detail="Enter a valid YouTube channel ID or handle.")


async def _youtube_get(client: httpx.AsyncClient, method: str, **params: Any) -> dict[str, Any]:
    if not settings.YOUTUBE_API_KEY:
        raise HTTPException(
            status_code=503,
            detail="YouTube integration is not configured. Set YOUTUBE_API_KEY on the backend.",
        )
    await consume_youtube_data_api_quota(method)
    try:
        response = await client.get(
            f"{API_BASE}/{method}",
            params={**params, "key": settings.YOUTUBE_API_KEY},
        )
    except httpx.TimeoutException:
        raise HTTPException(status_code=504, detail="YouTube API request timed out.") from None
    except httpx.HTTPError:
        raise HTTPException(status_code=502, detail="Could not reach YouTube API.") from None

    if response.status_code >= 400:
        try:
            error = response.json().get("error", {})
            reasons = {
                item.get("reason", "")
                for item in error.get("errors", [])
                if isinstance(item, dict)
            }
        except (ValueError, AttributeError):
            reasons = set()
        if "quotaExceeded" in reasons or "dailyLimitExceeded" in reasons:
            raise HTTPException(status_code=503, detail="YouTube API quota has been exhausted.")
        if response.status_code == 404 or "channelNotFound" in reasons:
            raise HTTPException(status_code=404, detail="YouTube channel was not found.")
        if response.status_code == 403 and ("keyInvalid" in reasons or "forbidden" in reasons):
            raise HTTPException(status_code=502, detail="YouTube API rejected the configured key.")
        raise HTTPException(status_code=502, detail="YouTube API returned an upstream error.")
    try:
        payload = response.json()
    except ValueError:
        raise HTTPException(status_code=502, detail="YouTube API returned an invalid response.") from None
    if not isinstance(payload, dict):
        raise HTTPException(status_code=502, detail="YouTube API returned an invalid response.")
    return payload


def normalize_channel(item: dict[str, Any]) -> dict[str, Any]:
    snippet = item.get("snippet") or {}
    statistics = item.get("statistics") or {}
    details = item.get("contentDetails") or {}
    return {
        "channel_id": item.get("id"),
        "title": snippet.get("title") or "Untitled channel",
        "description": snippet.get("description") or "",
        "custom_url": snippet.get("customUrl"),
        "thumbnail_url": ((snippet.get("thumbnails") or {}).get("high") or (snippet.get("thumbnails") or {}).get("default") or {}).get("url"),
        "published_at": snippet.get("publishedAt"),
        "country": snippet.get("country"),
        "subscriber_count": int(statistics["subscriberCount"]) if statistics.get("subscriberCount") is not None else None,
        "view_count": int(statistics["viewCount"]) if statistics.get("viewCount") is not None else None,
        "video_count": int(statistics["videoCount"]) if statistics.get("videoCount") is not None else None,
        "uploads_playlist_id": (details.get("relatedPlaylists") or {}).get("uploads"),
    }


def normalize_video(item: dict[str, Any]) -> dict[str, Any]:
    snippet = item.get("snippet") or {}
    statistics = item.get("statistics") or {}
    content = item.get("contentDetails") or {}
    thumbnails = snippet.get("thumbnails") or {}
    thumbnail = thumbnails.get("high") or thumbnails.get("medium") or thumbnails.get("default") or {}
    return {
        "video_id": item.get("id"),
        "title": snippet.get("title") or "Untitled video",
        "description": snippet.get("description") or "",
        "thumbnail_url": thumbnail.get("url"),
        "published_at": snippet.get("publishedAt"),
        "duration": content.get("duration"),
        "view_count": int(statistics["viewCount"]) if statistics.get("viewCount") is not None else None,
        "like_count": int(statistics["likeCount"]) if statistics.get("likeCount") is not None else None,
        "comment_count": int(statistics["commentCount"]) if statistics.get("commentCount") is not None else None,
    }


async def get_channel(identifier: str) -> dict[str, Any]:
    kind, value = validate_channel_identifier(identifier)
    cache_key = f"channel:{kind}:{value.lower()}"
    cached = await _cache_get(cache_key)
    if cached is not None:
        return cached

    async with httpx.AsyncClient(timeout=httpx.Timeout(8.0, connect=4.0)) as client:
        payload = await _youtube_get(
            client,
            "channels",
            part="snippet,statistics,contentDetails",
            **{kind: value},
            maxResults=1,
        )
    items = payload.get("items") or []
    if not items:
        raise HTTPException(status_code=404, detail="YouTube channel was not found.")
    result = normalize_channel(items[0])
    await _cache_set(cache_key, result)
    return result


async def get_channel_videos(channel_id: str, limit: int = 10) -> dict[str, Any]:
    if not CHANNEL_ID_RE.fullmatch(channel_id.strip()):
        raise HTTPException(status_code=422, detail="A valid YouTube channel ID is required.")
    if not 1 <= limit <= 50:
        raise HTTPException(status_code=422, detail="Limit must be between 1 and 50.")

    cache_key = f"videos:{channel_id}:{limit}"
    cached = await _cache_get(cache_key)
    if cached is not None:
        return cached

    async with httpx.AsyncClient(timeout=httpx.Timeout(8.0, connect=4.0)) as client:
        channel_payload = await _youtube_get(
            client, "channels", part="contentDetails", id=channel_id, maxResults=1
        )
        channel_items = channel_payload.get("items") or []
        if not channel_items:
            raise HTTPException(status_code=404, detail="YouTube channel was not found.")
        uploads_id = ((channel_items[0].get("contentDetails") or {}).get("relatedPlaylists") or {}).get("uploads")
        if not uploads_id:
            result = {"channel_id": channel_id, "videos": [], "retrieved_at": time.time()}
            await _cache_set(cache_key, result)
            return result

        playlist_payload = await _youtube_get(
            client,
            "playlistItems",
            part="contentDetails",
            playlistId=uploads_id,
            maxResults=limit,
        )
        video_ids = [
            entry.get("contentDetails", {}).get("videoId")
            for entry in playlist_payload.get("items", [])
            if entry.get("contentDetails", {}).get("videoId")
        ]
        videos: list[dict[str, Any]] = []
        if video_ids:
            video_payload = await _youtube_get(
                client,
                "videos",
                part="snippet,statistics,contentDetails",
                id=",".join(video_ids),
                maxResults=len(video_ids),
            )
            videos = [normalize_video(item) for item in video_payload.get("items", [])]

    result = {"channel_id": channel_id, "videos": videos, "retrieved_at": time.time()}
    await _cache_set(cache_key, result)
    return result
