"""Scheduled, idempotent YouTube owner-analytics synchronization.

Redis SET NX locks prevent overlapping runs for the same connection across
multiple Celery workers. Only active owner-consented connections with refresh
credentials are eligible for unattended synchronization.
"""
from __future__ import annotations

import asyncio
import logging
from datetime import date, datetime, timedelta, timezone

import redis
from celery import shared_task
from fastapi import HTTPException
from sqlalchemy import select, delete

from app.core.config import settings
from app.core.database import AsyncSessionLocal, engine
from app.models.models import (
    YouTubeChannelMetadata,
    YouTubeOAuthConnection,
    YouTubeDailyAnalytics,
    YouTubeVideoPeriodMetric,
    YouTubeAIInsight,
    YouTubeSyncRun,
    SecurityAuditEvent,
)
from app.services.youtube_analytics_service import (
    ReauthorizationRequired,
    get_valid_access_token,
    sync_youtube_reports,
)
from app.services.youtube_oauth_service import (
    OAuthProviderError,
    OAuthReauthorizationRequired,
    fetch_owned_channels,
)

logger = logging.getLogger(__name__)
LOCK_TTL_SECONDS = 6 * 60 * 60
LOCK_PREFIX = "ai-dashboard:youtube-sync:connection:"




async def _refresh_channel_metadata_if_due(db, connection, metadata) -> YouTubeChannelMetadata | None:
    """Refresh non-statistical channel metadata before its 30-day retention window."""
    now = datetime.now(timezone.utc)
    refreshed_at = metadata.metadata_refreshed_at if metadata else None
    if refreshed_at is not None:
        if refreshed_at.tzinfo is None:
            refreshed_at = refreshed_at.replace(tzinfo=timezone.utc)
        if refreshed_at > now - timedelta(days=25):
            return metadata

    try:
        access_token = await get_valid_access_token(db, connection)
        channels = await fetch_owned_channels(access_token)
    except OAuthReauthorizationRequired as exc:
        connection.status = "reauthorization_required"
        connection.reauthorization_required_at = connection.reauthorization_required_at or now
        await db.flush()
        raise ReauthorizationRequired("Reconnect this YouTube channel to continue syncing.") from exc

    channel = next(
        (item for item in channels if item.get("id") == connection.external_account_id),
        None,
    )
    if channel is None:
        connection.status = "reauthorization_required"
        connection.reauthorization_required_at = connection.reauthorization_required_at or now
        await db.flush()
        raise ReauthorizationRequired("The authorized channel could not be confirmed. Reconnect to continue.")

    snippet = channel.get("snippet") or {}
    if metadata is None:
        metadata = YouTubeChannelMetadata(
            user_id=connection.user_id,
            connection_id=connection.id,
        )
        db.add(metadata)
    connection.account_name = snippet.get("title") or connection.account_name
    thumbnails = snippet.get("thumbnails") or {}
    thumbnail = (thumbnails.get("high") or thumbnails.get("medium") or thumbnails.get("default") or {}).get("url")
    if thumbnail:
        connection.account_avatar = thumbnail
    published_at = snippet.get("publishedAt")
    if published_at:
        try:
            metadata.channel_created_at = datetime.fromisoformat(published_at.replace("Z", "+00:00"))
        except (TypeError, ValueError):
            pass
    metadata.metadata_refreshed_at = now
    await db.flush()
    return metadata


async def _sync_connection_async(connection_id: int) -> dict[str, object]:
    today = datetime.now(ZoneInfo("America/Los_Angeles")).date()
    # YouTube Analytics reports can lag. Re-fetch a small overlap on every run.
    end_date = today - timedelta(days=3)
    async with AsyncSessionLocal() as db:
        result = await db.execute(
            select(YouTubeOAuthConnection).where(
                YouTubeOAuthConnection.id == connection_id,
                YouTubeOAuthConnection.platform == "youtube",
                YouTubeOAuthConnection.status == "active",
                YouTubeOAuthConnection.refresh_token_encrypted.is_not(None),
            )
        )
        connection = result.scalars().first()
        if connection is None:
            return {"connection_id": connection_id, "status": "skipped"}

        metadata_result = await db.execute(
            select(YouTubeChannelMetadata).where(
                YouTubeChannelMetadata.connection_id == connection.id,
                YouTubeChannelMetadata.user_id == connection.user_id,
            )
        )
        metadata = metadata_result.scalars().first()
        try:
            metadata = await _refresh_channel_metadata_if_due(db, connection, metadata)
        except ReauthorizationRequired:
            await db.commit()
            return {"connection_id": connection_id, "status": "reauthorization_required"}
        except HTTPException as exc:
            await db.rollback()
            logger.warning("YouTube metadata refresh blocked for connection_id=%s status=%s", connection_id, exc.status_code)
            return {"connection_id": connection_id, "status": "quota_limited" if exc.status_code == 429 else "provider_error"}
        except OAuthProviderError:
            await db.rollback()
            logger.warning("YouTube metadata refresh failed for connection_id=%s", connection_id)
            return {"connection_id": connection_id, "status": "provider_error"}
        if metadata and metadata.last_synced_at:
            last_sync = metadata.last_synced_at
            if last_sync.tzinfo is None:
                last_sync = last_sync.replace(tzinfo=timezone.utc)
            start_date = max(date.min, last_sync.date() - timedelta(days=2))
        else:
            start_date = end_date - timedelta(days=max(1, min(settings.YOUTUBE_SYNC_INITIAL_LOOKBACK_DAYS, 365)) - 1)

        if metadata and metadata.channel_created_at:
            created_at = metadata.channel_created_at
            if created_at.tzinfo is None:
                created_at = created_at.replace(tzinfo=timezone.utc)
            start_date = max(start_date, created_at.date())
        if start_date > end_date:
            return {"connection_id": connection_id, "status": "no_reportable_range"}

        # Each scheduled run is deliberately bounded to avoid long-running provider jobs.
        max_days = max(1, min(settings.YOUTUBE_SYNC_MAX_WINDOW_DAYS, 365))
        start_date = max(start_date, end_date - timedelta(days=max_days - 1))

        run = YouTubeSyncRun(
            user_id=connection.user_id,
            connection_id=connection.id,
            requested_start_date=start_date,
            requested_end_date=end_date,
            status="running",
        )
        db.add(run)
        await db.commit()
        await db.refresh(run)
        try:
            daily_count, video_count = await sync_youtube_reports(
                db, connection, start_date=start_date, end_date=end_date
            )
            completed = datetime.now(timezone.utc)
            run.status = "completed"
            run.daily_rows_upserted = daily_count
            run.video_rows_upserted = video_count
            run.completed_at = completed
            if metadata is None:
                metadata = YouTubeChannelMetadata(
                    user_id=connection.user_id,
                    connection_id=connection.id,
                )
                db.add(metadata)
            metadata.last_synced_at = completed
            await db.commit()
            return {
                "connection_id": connection_id,
                "status": "completed",
                "daily_rows": daily_count,
                "video_rows": video_count,
                "start_date": start_date.isoformat(),
                "end_date": end_date.isoformat(),
            }
        except ReauthorizationRequired:
            await db.rollback()
            connection = await db.get(YouTubeOAuthConnection, connection_id)
            failed_run = await db.get(YouTubeSyncRun, run.id)
            if connection:
                connection.status = "reauthorization_required"
                connection.reauthorization_required_at = connection.reauthorization_required_at or datetime.now(timezone.utc)
            if failed_run:
                failed_run.status = "reauthorization_required"
                failed_run.error_code = "reauthorization_required"
                failed_run.completed_at = datetime.now(timezone.utc)
            await db.commit()
            return {"connection_id": connection_id, "status": "reauthorization_required"}
        except HTTPException as exc:
            await db.rollback()
            failed_run = await db.get(YouTubeSyncRun, run.id)
            if failed_run:
                failed_run.status = "failed"
                failed_run.error_code = "quota_exceeded" if exc.status_code == 429 else "upstream_error"
                failed_run.completed_at = datetime.now(timezone.utc)
            await db.commit()
            logger.warning("YouTube sync blocked for connection_id=%s status=%s", connection_id, exc.status_code)
            return {"connection_id": connection_id, "status": "quota_limited" if exc.status_code == 429 else "provider_error"}
        except OAuthProviderError:
            await db.rollback()
            failed_run = await db.get(YouTubeSyncRun, run.id)
            if failed_run:
                failed_run.status = "failed"
                failed_run.error_code = "provider_error"
                failed_run.completed_at = datetime.now(timezone.utc)
            await db.commit()
            logger.warning("YouTube provider sync failed for connection_id=%s", connection_id)
            return {"connection_id": connection_id, "status": "provider_error"}
        except Exception:
            await db.rollback()
            failed_run = await db.get(YouTubeSyncRun, run.id)
            if failed_run:
                failed_run.status = "failed"
                failed_run.error_code = "internal_error"
                failed_run.completed_at = datetime.now(timezone.utc)
            await db.commit()
            logger.exception("Unexpected scheduled YouTube sync failure for connection_id=%s", connection_id)
            return {"connection_id": connection_id, "status": "failed"}


@shared_task(
    bind=True,
    name="app.workers.youtube_sync_tasks.sync_all_youtube_channels",
    autoretry_for=(redis.RedisError,),
    retry_backoff=True,
    retry_kwargs={"max_retries": 3},
)
def sync_all_youtube_channels(self) -> dict[str, object]:
    """Discover eligible connections and sync each under a distributed lock."""
    return asyncio.run(_sync_all_youtube_channels_async(self.request.id))


async def _sync_all_youtube_channels_async(task_id: str | None) -> dict[str, object]:
    client = redis.Redis.from_url(settings.REDIS_URL, decode_responses=True, socket_timeout=5)
    results: list[dict[str, object]] = []
    try:
        async with AsyncSessionLocal() as db:
            rows = await db.execute(
                select(YouTubeOAuthConnection.id).where(
                    YouTubeOAuthConnection.platform == "youtube",
                    YouTubeOAuthConnection.status == "active",
                    YouTubeOAuthConnection.refresh_token_encrypted.is_not(None),
                ).order_by(YouTubeOAuthConnection.id.asc())
            )
            connection_ids = list(rows.scalars().all())

        # Keep all SQLAlchemy async work in one event loop for the lifetime of
        # the worker task; asyncio.run() per channel can invalidate pooled drivers.
        for connection_id in connection_ids:
            key = f"{LOCK_PREFIX}{connection_id}"
            lock_token = task_id or str(datetime.now(timezone.utc).timestamp())
            acquired = client.set(key, lock_token, nx=True, ex=LOCK_TTL_SECONDS)
            if not acquired:
                results.append({"connection_id": connection_id, "status": "already_running"})
                continue
            try:
                results.append(await _sync_connection_async(connection_id))
            finally:
                # Compare-and-delete avoids releasing a lock acquired by another task
                # if the TTL elapsed and the key was subsequently replaced.
                client.eval(
                    "if redis.call('get', KEYS[1]) == ARGV[1] then return redis.call('del', KEYS[1]) else return 0 end",
                    1,
                    key,
                    lock_token,
                )
        return {"processed": len(connection_ids), "results": results}
    finally:
        client.close()
        # Celery tasks use asyncio.run(); dispose pooled async connections before
        # that event loop closes so the next task can safely create a fresh pool.
        await engine.dispose()


@shared_task(
    name="app.workers.youtube_sync_tasks.purge_expired_security_audit_events",
    autoretry_for=(redis.RedisError,),
    retry_backoff=True,
    retry_kwargs={"max_retries": 3},
)
def purge_expired_security_audit_events() -> dict[str, int]:
    """Delete security audit metadata past the configured retention period."""
    return asyncio.run(_purge_expired_security_audit_events_async())


async def _purge_expired_security_audit_events_async() -> dict[str, int]:
    retention_days = max(30, min(settings.SECURITY_AUDIT_RETENTION_DAYS, 3650))
    cutoff = datetime.now(timezone.utc) - timedelta(days=retention_days)
    try:
        async with AsyncSessionLocal() as db:
            result = await db.execute(
                delete(SecurityAuditEvent).where(SecurityAuditEvent.created_at < cutoff)
            )
            await db.commit()
            return {"deleted_events": result.rowcount or 0}
    finally:
        # Celery invokes each task in its own asyncio.run() loop.
        await engine.dispose()

@shared_task(
    name="app.workers.youtube_sync_tasks.purge_unverified_youtube_data",
    autoretry_for=(redis.RedisError,),
    retry_backoff=True,
    retry_kwargs={"max_retries": 3},
)
def purge_unverified_youtube_data() -> dict[str, int]:
    """Delete owner data when authorization has remained unverifiable for 30 days."""
    return asyncio.run(_purge_unverified_youtube_data_async())


async def _purge_unverified_youtube_data_async() -> dict[str, int]:
    cutoff = datetime.now(timezone.utc) - timedelta(days=30)
    try:
        async with AsyncSessionLocal() as db:
            rows = await db.execute(
                select(YouTubeOAuthConnection.id).where(
                    YouTubeOAuthConnection.platform == "youtube",
                    YouTubeOAuthConnection.status == "reauthorization_required",
                    YouTubeOAuthConnection.reauthorization_required_at.is_not(None),
                    YouTubeOAuthConnection.reauthorization_required_at <= cutoff,
                )
            )
            connection_ids = list(rows.scalars().all())
            if not connection_ids:
                return {"connections_purged": 0, "daily_rows": 0, "video_rows": 0, "insights": 0}

            daily = await db.execute(delete(YouTubeDailyAnalytics).where(YouTubeDailyAnalytics.connection_id.in_(connection_ids)))
            videos = await db.execute(delete(YouTubeVideoPeriodMetric).where(YouTubeVideoPeriodMetric.connection_id.in_(connection_ids)))
            insights = await db.execute(delete(YouTubeAIInsight).where(YouTubeAIInsight.connection_id.in_(connection_ids)))
            await db.execute(delete(YouTubeChannelMetadata).where(YouTubeChannelMetadata.connection_id.in_(connection_ids)))
            await db.execute(delete(YouTubeSyncRun).where(YouTubeSyncRun.connection_id.in_(connection_ids)))
            connections = await db.execute(
                select(YouTubeOAuthConnection).where(YouTubeOAuthConnection.id.in_(connection_ids))
            )
            for connection in connections.scalars().all():
                # Delete the connection itself so no stale YouTube identifiers,
                # profile metadata, or OAuth credentials remain after the retention window.
                await db.delete(connection)
            await db.commit()
            return {
                "connections_purged": len(connection_ids),
                "daily_rows": daily.rowcount or 0,
                "video_rows": videos.rowcount or 0,
                "insights": insights.rowcount or 0,
            }
    finally:
        await engine.dispose()



@shared_task(
    bind=True,
    name="app.workers.youtube_sync_tasks.sync_youtube_channel",
    autoretry_for=(redis.RedisError,),
    retry_backoff=True,
    retry_kwargs={"max_retries": 3},
)
def sync_youtube_channel(self, connection_id: int) -> dict[str, object]:
    """Queue the first owner-authorized sync immediately after OAuth connection."""
    return asyncio.run(_sync_youtube_channel_async(connection_id, self.request.id))


async def _sync_youtube_channel_async(connection_id: int, task_id: str | None) -> dict[str, object]:
    client = redis.Redis.from_url(settings.REDIS_URL, decode_responses=True, socket_timeout=5)
    key = f"{LOCK_PREFIX}{connection_id}"
    lock_token = task_id or str(datetime.now(timezone.utc).timestamp())
    try:
        acquired = client.set(key, lock_token, nx=True, ex=LOCK_TTL_SECONDS)
        if not acquired:
            return {"connection_id": connection_id, "status": "already_running"}
        return await _sync_connection_async(connection_id)
    finally:
        try:
            client.eval(
                "if redis.call('get', KEYS[1]) == ARGV[1] then return redis.call('del', KEYS[1]) else return 0 end",
                1,
                key,
                lock_token,
            )
        finally:
            client.close()
            await engine.dispose()
