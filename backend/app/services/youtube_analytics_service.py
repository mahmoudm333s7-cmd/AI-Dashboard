"""YouTube Analytics ingestion and persistence.

Only OAuth-authorized channel reports are queried here. Public Data API
lookups remain separate in youtube_service.py.
"""
from __future__ import annotations

from datetime import date, datetime, timedelta, timezone
from typing import Any

import httpx
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.models import (
    YouTubeDailyAnalytics,
    YouTubeOAuthConnection,
    YouTubeVideoPeriodMetric,
)
from app.services.youtube_service import consume_youtube_data_api_quota
from app.services.youtube_oauth_service import (
    OAuthProviderError,
    OAuthReauthorizationRequired,
    decrypt_token,
    encrypt_token,
    refresh_access_token,
)

YOUTUBE_ANALYTICS_REPORTS_ENDPOINT = "https://youtubeanalytics.googleapis.com/v2/reports"
YOUTUBE_VIDEOS_ENDPOINT = "https://www.googleapis.com/youtube/v3/videos"
REPORT_TIMEZONE = "America/Los_Angeles"


class ReauthorizationRequired(Exception):
    """The user must reconnect because no usable refresh credential exists."""


def _as_utc(value: datetime | None) -> datetime | None:
    if value is None:
        return None
    return value.replace(tzinfo=timezone.utc) if value.tzinfo is None else value.astimezone(timezone.utc)


def _metric_int(value: Any) -> int | None:
    if value is None:
        return None
    try:
        return int(float(value))
    except (TypeError, ValueError, OverflowError):
        return None


async def get_valid_access_token(
    db: AsyncSession, connection: YouTubeOAuthConnection
) -> str:
    now = datetime.now(timezone.utc)
    expires_at = _as_utc(connection.token_expires_at)
    if expires_at is None or expires_at > now + timedelta(seconds=90):
        try:
            return decrypt_token(connection.access_token_encrypted)
        except (ValueError, RuntimeError) as exc:
            raise OAuthProviderError("Stored YouTube credentials are unavailable.") from exc

    if not connection.refresh_token_encrypted:
        connection.status = "reauthorization_required"
        connection.reauthorization_required_at = getattr(connection, "reauthorization_required_at", None) or now
        await db.flush()
        raise ReauthorizationRequired("Reconnect this YouTube channel to continue syncing.")

    try:
        refresh_token = decrypt_token(connection.refresh_token_encrypted)
        refreshed = await refresh_access_token(refresh_token)
        access_token = refreshed["access_token"]
        expires_in = max(0, int(refreshed.get("expires_in", 3600)))
    except OAuthReauthorizationRequired as exc:
        connection.status = "reauthorization_required"
        connection.reauthorization_required_at = getattr(connection, "reauthorization_required_at", None) or now
        await db.flush()
        raise ReauthorizationRequired("Reconnect this YouTube channel to continue syncing.") from exc
    except (ValueError, RuntimeError, TypeError, OAuthProviderError) as exc:
        raise OAuthProviderError("Could not refresh the YouTube authorization.") from exc

    connection.access_token_encrypted = encrypt_token(access_token)
    if refreshed.get("refresh_token"):
        connection.refresh_token_encrypted = encrypt_token(refreshed["refresh_token"])
    connection.token_expires_at = now + timedelta(seconds=expires_in)
    connection.status = "active"
    connection.reauthorization_required_at = None
    await db.flush()
    return access_token


async def _query_report(
    access_token: str,
    channel_id: str,
    params: dict[str, Any],
    *,
    paginate: bool = True,
) -> list[dict[str, Any]]:
    query_base = {"ids": f"channel=={channel_id}", **params}
    page_size = min(max(int(query_base.pop("maxResults", 200)), 1), 200)
    start_index = 1
    all_rows: list[dict[str, Any]] = []
    column_names: list[str] | None = None

    while True:
        query = {
            **query_base,
            "maxResults": page_size,
            "startIndex": start_index,
        }
        try:
            async with httpx.AsyncClient(timeout=30.0) as client:
                response = await client.get(
                    YOUTUBE_ANALYTICS_REPORTS_ENDPOINT,
                    params=query,
                    headers={"Authorization": f"Bearer {access_token}"},
                )
            if response.status_code == 401:
                raise ReauthorizationRequired("Reconnect this YouTube channel to continue syncing.")
            if response.status_code != 200:
                raise OAuthProviderError("YouTube Analytics rejected the report request.")
            payload = response.json()
        except (httpx.HTTPError, ValueError) as exc:
            raise OAuthProviderError("YouTube Analytics is temporarily unavailable.") from exc

        if not isinstance(payload, dict):
            raise OAuthProviderError("YouTube Analytics returned an unexpected report.")
        headers = payload.get("columnHeaders") or []
        rows = payload.get("rows") or []
        if not isinstance(headers, list) or not isinstance(rows, list):
            raise OAuthProviderError("YouTube Analytics returned an invalid report structure.")
        names = [item.get("name") for item in headers if isinstance(item, dict)]
        if len(names) != len(headers):
            raise OAuthProviderError("YouTube Analytics returned invalid column metadata.")
        if column_names is None:
            column_names = names
        elif names != column_names:
            raise OAuthProviderError("YouTube Analytics changed report columns during pagination.")

        page = [
            dict(zip(names, row))
            for row in rows
            if isinstance(row, list) and len(row) == len(names)
        ]
        all_rows.extend(page)
        if not paginate or len(page) < page_size:
            break
        if not page:
            break
        start_index += len(page)

    return all_rows

async def _video_metadata(access_token: str, video_ids: list[str]) -> dict[str, dict[str, Any]]:
    if not video_ids:
        return {}
    await consume_youtube_data_api_quota("videos")
    try:
        async with httpx.AsyncClient(timeout=20.0) as client:
            response = await client.get(
                YOUTUBE_VIDEOS_ENDPOINT,
                params={"part": "snippet", "id": ",".join(video_ids[:50])},
                headers={"Authorization": f"Bearer {access_token}"},
            )
        if response.status_code != 200:
            return {}
        payload = response.json()
    except (httpx.HTTPError, ValueError):
        return {}
    items = payload.get("items", []) if isinstance(payload, dict) else []
    metadata: dict[str, dict[str, Any]] = {}
    for item in items:
        if not isinstance(item, dict) or not item.get("id"):
            continue
        snippet = item.get("snippet") or {}
        thumbnails = snippet.get("thumbnails") or {}
        thumb = thumbnails.get("high") or thumbnails.get("medium") or thumbnails.get("default") or {}
        metadata[item["id"]] = {
            "title": snippet.get("title"),
            "thumbnail_url": thumb.get("url") if isinstance(thumb, dict) else None,
        }
    return metadata


async def sync_youtube_reports(
    db: AsyncSession,
    connection: YouTubeOAuthConnection,
    *,
    start_date: date,
    end_date: date,
) -> tuple[int, int]:
    access_token = await get_valid_access_token(db, connection)

    daily_rows = await _query_report(access_token, connection.external_account_id, {
        "startDate": start_date.isoformat(),
        "endDate": end_date.isoformat(),
        "metrics": "views,subscribersGained,subscribersLost",
        "dimensions": "day",
        "sort": "day",
        "maxResults": 500,
    })
    video_rows = await _query_report(access_token, connection.external_account_id, {
        "startDate": start_date.isoformat(),
        "endDate": end_date.isoformat(),
        "metrics": "views,likes,comments",
        "dimensions": "video",
        "sort": "-views",
        "maxResults": 50,
    }, paginate=False)

    daily_count = 0
    for item in daily_rows:
        try:
            report_date = date.fromisoformat(str(item["day"]))
        except (KeyError, TypeError, ValueError):
            continue
        result = await db.execute(
            select(YouTubeDailyAnalytics).where(
                YouTubeDailyAnalytics.connection_id == connection.id,
                YouTubeDailyAnalytics.report_date == report_date,
            )
        )
        record = result.scalars().first()
        values = {
            "views": _metric_int(item.get("views")),
            "subscribers_gained": _metric_int(item.get("subscribersGained")),
            "subscribers_lost": _metric_int(item.get("subscribersLost")),
            "report_timezone": REPORT_TIMEZONE,
            "fetched_at": datetime.now(timezone.utc),
        }
        if record is None:
            record = YouTubeDailyAnalytics(
                user_id=connection.user_id,
                connection_id=connection.id,
                report_date=report_date,
                **values,
            )
            db.add(record)
        else:
            for key, value in values.items():
                setattr(record, key, value)
        daily_count += 1

    video_ids = [str(item.get("video")) for item in video_rows if item.get("video")]
    metadata = await _video_metadata(access_token, video_ids)
    video_count = 0
    for item in video_rows:
        video_id = item.get("video")
        if not video_id:
            continue
        result = await db.execute(
            select(YouTubeVideoPeriodMetric).where(
                YouTubeVideoPeriodMetric.connection_id == connection.id,
                YouTubeVideoPeriodMetric.video_id == video_id,
                YouTubeVideoPeriodMetric.period_start == start_date,
                YouTubeVideoPeriodMetric.period_end == end_date,
            )
        )
        record = result.scalars().first()
        details = metadata.get(video_id, {})
        values = {
            "title": details.get("title"),
            "thumbnail_url": details.get("thumbnail_url"),
            "views": _metric_int(item.get("views")),
            "likes": _metric_int(item.get("likes")),
            "comments": _metric_int(item.get("comments")),
            "fetched_at": datetime.now(timezone.utc),
        }
        if record is None:
            record = YouTubeVideoPeriodMetric(
                user_id=connection.user_id,
                connection_id=connection.id,
                video_id=video_id,
                period_start=start_date,
                period_end=end_date,
                **values,
            )
            db.add(record)
        else:
            for key, value in values.items():
                setattr(record, key, value)
        video_count += 1

    await db.flush()
    return daily_count, video_count
