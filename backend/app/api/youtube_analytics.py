"""Authenticated endpoints for syncing and reading YouTube owner analytics."""
from __future__ import annotations

from datetime import date, datetime, timedelta, timezone
from zoneinfo import ZoneInfo
from contextlib import asynccontextmanager
import secrets

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from redis.asyncio import Redis
from redis.exceptions import RedisError

from app.api.auth import get_current_user
from app.core.database import get_db
from app.models.models import (
    User,
    YouTubeDailyAnalytics,
    YouTubeOAuthConnection,
    YouTubeChannelMetadata,
    YouTubeSyncRun,
    YouTubeVideoPeriodMetric,
    YouTubeAIInsight,
)
from app.services.statistics_service import describe, public_engagement_rate
from app.services.ai_service import AIService
from app.core.config import settings
from app.core.provider_limits import enforce_youtube_sync_budget
from app.core.provider_limits import enforce_gemini_budget
from app.services.youtube_analytics_service import (
    ReauthorizationRequired,
    sync_youtube_reports,
)
from app.services.youtube_oauth_service import OAuthProviderError

router = APIRouter(prefix="/youtube/analytics", tags=["YouTube Owner Analytics"])


@asynccontextmanager
async def _connection_sync_lock(connection_id: int):
    """Share the worker lock so manual and scheduled syncs cannot overlap."""
    client = Redis.from_url(settings.REDIS_URL, decode_responses=True, socket_timeout=2)
    key = f"ai-dashboard:youtube-sync:connection:{connection_id}"
    token = secrets.token_urlsafe(24)
    try:
        try:
            acquired = await client.set(key, token, nx=True, ex=6 * 60 * 60)
        except RedisError as exc:
            raise HTTPException(status_code=503, detail="Sync coordination is unavailable. Try again later.") from exc
        if not acquired:
            raise HTTPException(status_code=409, detail="A sync is already running for this YouTube channel.")
        try:
            yield
        finally:
            try:
                await client.eval(
                    "if redis.call('get', KEYS[1]) == ARGV[1] then return redis.call('del', KEYS[1]) else return 0 end",
                    1, key, token,
                )
            except RedisError:
                pass
    finally:
        await client.aclose()


async def _owned_connection(
    db: AsyncSession, user_id: int, connection_id: int
) -> YouTubeOAuthConnection:
    result = await db.execute(
        select(YouTubeOAuthConnection).where(
            YouTubeOAuthConnection.id == connection_id,
            YouTubeOAuthConnection.user_id == user_id,
            YouTubeOAuthConnection.platform == "youtube",
        )
    )
    connection = result.scalars().first()
    if connection is None:
        raise HTTPException(status_code=404, detail="YouTube connection not found.")
    return connection


@router.post("/{connection_id}/sync")
async def sync_channel_analytics(
    connection_id: int,
    start_date: date | None = Query(default=None),
    end_date: date | None = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    connection = await _owned_connection(db, current_user.id, connection_id)
    today = datetime.now(ZoneInfo("America/Los_Angeles")).date()
    latest_allowed_date = today - timedelta(days=1)
    default_end_date = today - timedelta(days=3)
    selected_end = end_date or default_end_date
    if selected_end > latest_allowed_date:
        raise HTTPException(
            status_code=422,
            detail="end_date must be yesterday or earlier; current-day analytics may be incomplete.",
        )

    if start_date is None:
        default_start = selected_end - timedelta(days=364)
        metadata_result = await db.execute(
            select(YouTubeChannelMetadata).where(
                YouTubeChannelMetadata.connection_id == connection.id,
                YouTubeChannelMetadata.user_id == current_user.id,
            )
        )
        channel_metadata = metadata_result.scalars().first()
        created_at = channel_metadata.channel_created_at if channel_metadata else None
        created_date = created_at.date() if created_at else default_start
        selected_start = max(created_date, default_start)
    else:
        selected_start = start_date

    if selected_start > selected_end:
        raise HTTPException(status_code=422, detail="start_date must be on or before end_date.")
    if (selected_end - selected_start).days > 364:
        raise HTTPException(
            status_code=422,
            detail="Sync windows are limited to 365 days. Run multiple bounded backfills for older history.",
        )

    await enforce_youtube_sync_budget(current_user.id)
    async with _connection_sync_lock(connection.id):
        run = YouTubeSyncRun(
            user_id=current_user.id,
            connection_id=connection.id,
            requested_start_date=selected_start,
            requested_end_date=selected_end,
            status="running",
        )
        db.add(run)
        await db.commit()
        await db.refresh(run)

        try:
            daily_count, video_count = await sync_youtube_reports(
                db,
                connection,
                start_date=selected_start,
                end_date=selected_end,
            )
            run.status = "completed"
            run.daily_rows_upserted = daily_count
            run.video_rows_upserted = video_count
            run.completed_at = datetime.now(timezone.utc)
            metadata_result = await db.execute(
                select(YouTubeChannelMetadata).where(
                    YouTubeChannelMetadata.connection_id == connection.id,
                    YouTubeChannelMetadata.user_id == current_user.id,
                )
            )
            channel_metadata = metadata_result.scalars().first()
            if channel_metadata is None:
                channel_metadata = YouTubeChannelMetadata(
                    user_id=current_user.id,
                    connection_id=connection.id,
                )
                db.add(channel_metadata)
            channel_metadata.last_synced_at = run.completed_at
            await db.commit()
        except HTTPException:
            await db.rollback()
            raise
        except ReauthorizationRequired:
            await db.rollback()
            failed_run = await db.get(YouTubeSyncRun, run.id)
            failed_connection = await db.get(YouTubeOAuthConnection, connection.id)
            if failed_connection:
                failed_connection.status = "reauthorization_required"
                failed_connection.reauthorization_required_at = failed_connection.reauthorization_required_at or datetime.now(timezone.utc)
            if failed_run:
                failed_run.status = "reauthorization_required"
                failed_run.error_code = "reauthorization_required"
                failed_run.completed_at = datetime.now(timezone.utc)
            await db.commit()
            raise HTTPException(
                status_code=409,
                detail="Reconnect this YouTube channel to continue syncing private analytics.",
            )
        except OAuthProviderError:
            await db.rollback()
            failed_run = await db.get(YouTubeSyncRun, run.id)
            if failed_run:
                failed_run.status = "failed"
                failed_run.error_code = "provider_error"
                failed_run.completed_at = datetime.now(timezone.utc)
            await db.commit()
            raise HTTPException(
                status_code=502,
                detail="YouTube Analytics could not complete this sync. Try again later.",
            )
        except Exception as exc:
            await db.rollback()
            failed_run = await db.get(YouTubeSyncRun, run.id)
            if failed_run:
                failed_run.status = "failed"
                failed_run.error_code = "internal_error"
                failed_run.completed_at = datetime.now(timezone.utc)
            await db.commit()
            raise HTTPException(
                status_code=500,
                detail="The analytics sync failed unexpectedly. No successful sync was recorded.",
            ) from exc

        return {
            "sync_id": run.id,
            "status": run.status,
            "connection_id": connection.id,
            "start_date": selected_start,
            "end_date": selected_end,
            "report_timezone": "America/Los_Angeles",
            "daily_rows_upserted": daily_count,
            "video_rows_upserted": video_count,
            "message": "No missing dates or metrics were filled with synthetic values.",
        }


@router.get("/capabilities")
async def get_analytics_capabilities(current_user: User = Depends(get_current_user)):
    return {
        "derived_metrics_approved": settings.YOUTUBE_DERIVED_METRICS_APPROVED,
        "report_timezone": "America/Los_Angeles",
    }


@router.get("/{connection_id}/growth")
async def get_channel_growth(
    connection_id: int,
    start_date: date | None = Query(default=None),
    end_date: date | None = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await _owned_connection(db, current_user.id, connection_id)
    query = select(YouTubeDailyAnalytics).where(
        YouTubeDailyAnalytics.connection_id == connection_id,
        YouTubeDailyAnalytics.user_id == current_user.id,
    )
    if start_date:
        query = query.where(YouTubeDailyAnalytics.report_date >= start_date)
    if end_date:
        query = query.where(YouTubeDailyAnalytics.report_date <= end_date)
    result = await db.execute(query.order_by(YouTubeDailyAnalytics.report_date.asc()))
    records = result.scalars().all()

    # Raw daily values are safe to display directly from the YouTube Analytics API.
    # Sums, net changes, cumulative values and custom statistics stay disabled unless
    # the API project owner has accepted the applicable YouTube policy amendment.
    daily = [
        {
            "date": record.report_date,
            "views": record.views,
            "subscribers_gained": record.subscribers_gained,
            "subscribers_lost": record.subscribers_lost,
        }
        for record in records
    ]
    monthly = []
    if settings.YOUTUBE_DERIVED_METRICS_APPROVED:
        monthly_map: dict[str, dict] = {}
        cumulative = 0
        cumulative_contiguous = True
        for index, record in enumerate(records):
            gained = record.subscribers_gained
            lost = record.subscribers_lost
            net = gained - lost if gained is not None and lost is not None else None
            if net is None:
                cumulative_contiguous = False
                cumulative_value = None
            elif cumulative_contiguous:
                cumulative += net
                cumulative_value = cumulative
            else:
                cumulative_value = None
            daily[index]["net_subscribers"] = net
            daily[index]["cumulative_net_subscriber_change"] = cumulative_value

            month_key = record.report_date.strftime("%Y-%m")
            bucket = monthly_map.setdefault(month_key, {
                "month": month_key,
                "views_values": [],
                "gained_values": [],
                "lost_values": [],
                "reported_days": 0,
                "views_days": 0,
                "subscriber_metric_days": 0,
            })
            bucket["reported_days"] += 1
            if record.views is not None:
                bucket["views_values"].append(record.views)
                bucket["views_days"] += 1
            if gained is not None:
                bucket["gained_values"].append(gained)
            if lost is not None:
                bucket["lost_values"].append(lost)
            if gained is not None and lost is not None:
                bucket["subscriber_metric_days"] += 1

        for key in sorted(monthly_map):
            bucket = monthly_map[key]
            gained_total = sum(bucket["gained_values"]) if bucket["gained_values"] else None
            lost_total = sum(bucket["lost_values"]) if bucket["lost_values"] else None
            monthly.append({
                "month": key,
                "reported_days": bucket["reported_days"],
                "views_days": bucket["views_days"],
                "subscriber_metric_days": bucket["subscriber_metric_days"],
                "views": sum(bucket["views_values"]) if bucket["views_values"] else None,
                "subscribers_gained": gained_total,
                "subscribers_lost": lost_total,
                "net_subscribers": (
                    gained_total - lost_total
                    if gained_total is not None and lost_total is not None
                    else None
                ),
            })

    return {
        "connection_id": connection_id,
        "report_timezone": "America/Los_Angeles",
        "sample_days": len(records),
        "earliest_available_date": records[0].report_date if records else None,
        "latest_available_date": records[-1].report_date if records else None,
        "daily": daily,
        "monthly": monthly,
        "derived_metrics_approved": settings.YOUTUBE_DERIVED_METRICS_APPROVED,
        "note": (
            "Raw daily metrics are shown as returned by YouTube Analytics. "
            "No sums, net changes, or custom statistics are calculated unless the API project has accepted the applicable YouTube policy amendment."
        ),
    }


@router.get("/{connection_id}/top-videos")
async def get_top_videos(
    connection_id: int,
    start_date: date,
    end_date: date,
    limit: int = Query(default=10, ge=1, le=50),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await _owned_connection(db, current_user.id, connection_id)
    if start_date > end_date:
        raise HTTPException(status_code=422, detail="start_date must be on or before end_date.")
    result = await db.execute(
        select(YouTubeVideoPeriodMetric).where(
            YouTubeVideoPeriodMetric.connection_id == connection_id,
            YouTubeVideoPeriodMetric.user_id == current_user.id,
            YouTubeVideoPeriodMetric.period_start == start_date,
            YouTubeVideoPeriodMetric.period_end == end_date,
        ).order_by(YouTubeVideoPeriodMetric.views.desc()).limit(limit)
    )
    records = result.scalars().all()
    return {
        "connection_id": connection_id,
        "period_start": start_date,
        "period_end": end_date,
        "count": len(records),
        "videos": [
            {
                "video_id": item.video_id,
                "title": item.title,
                "thumbnail_url": item.thumbnail_url,
                "views": item.views,
                "likes": item.likes,
                "comments": item.comments,
                "fetched_at": item.fetched_at,
            }
            for item in records
        ],
        "note": "Ranked within the requested period; this is not an all-time ranking unless the selected period covers all available history.",
    }


@router.get("/{connection_id}/sync-runs")
async def list_sync_runs(
    connection_id: int,
    limit: int = Query(default=10, ge=1, le=50),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await _owned_connection(db, current_user.id, connection_id)
    result = await db.execute(
        select(YouTubeSyncRun).where(
            YouTubeSyncRun.connection_id == connection_id,
            YouTubeSyncRun.user_id == current_user.id,
        ).order_by(YouTubeSyncRun.started_at.desc()).limit(limit)
    )
    return [
        {
            "id": item.id,
            "start_date": item.requested_start_date,
            "end_date": item.requested_end_date,
            "status": item.status,
            "daily_rows_upserted": item.daily_rows_upserted,
            "video_rows_upserted": item.video_rows_upserted,
            "error_code": item.error_code,
            "started_at": item.started_at,
            "completed_at": item.completed_at,
        }
        for item in result.scalars().all()
    ]



@router.get("/{connection_id}/statistics")
async def get_video_statistics(
    connection_id: int,
    start_date: date,
    end_date: date,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await _owned_connection(db, current_user.id, connection_id)
    if not settings.YOUTUBE_DERIVED_METRICS_APPROVED:
        raise HTTPException(status_code=403, detail="Custom analytics statistics are disabled until the YouTube analytics policy amendment is accepted for this API project.")
    if start_date > end_date:
        raise HTTPException(status_code=422, detail="start_date must be on or before end_date.")
    result = await db.execute(
        select(YouTubeVideoPeriodMetric).where(
            YouTubeVideoPeriodMetric.connection_id == connection_id,
            YouTubeVideoPeriodMetric.user_id == current_user.id,
            YouTubeVideoPeriodMetric.period_start == start_date,
            YouTubeVideoPeriodMetric.period_end == end_date,
        ).order_by(YouTubeVideoPeriodMetric.views.desc())
    )
    records = result.scalars().all()
    engagement_rates = [
        public_engagement_rate(views=item.views, likes=item.likes, comments=item.comments)
        for item in records
    ]
    return {
        "connection_id": connection_id,
        "period_start": start_date,
        "period_end": end_date,
        "sample_size": len(records),
        "sample_scope": "Up to the top 50 videos returned by the YouTube Analytics report for this period.",
        "views": describe([item.views for item in records]),
        "likes": describe([item.likes for item in records]),
        "comments": describe([item.comments for item in records]),
        "public_engagement_rate": describe(engagement_rates),
        "note": "Average and Median describe the returned video sample, not every video ever published. Public Engagement Rate is (likes + comments) / views * 100 and is not a YouTube Studio metric.",
    }


@router.get("/{connection_id}/insights")
async def get_saved_ai_insight(
    connection_id: int,
    start_date: date,
    end_date: date,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await _owned_connection(db, current_user.id, connection_id)
    if not settings.YOUTUBE_DERIVED_METRICS_APPROVED:
        raise HTTPException(status_code=403, detail="AI insights based on YouTube API data are disabled until the YouTube analytics policy amendment is accepted for this API project.")
    result = await db.execute(
        select(YouTubeAIInsight).where(
            YouTubeAIInsight.connection_id == connection_id,
            YouTubeAIInsight.user_id == current_user.id,
            YouTubeAIInsight.period_start == start_date,
            YouTubeAIInsight.period_end == end_date,
        ).order_by(YouTubeAIInsight.generated_at.desc()).limit(1)
    )
    insight = result.scalars().first()
    if insight is None:
        raise HTTPException(status_code=404, detail="No AI insight has been generated for this period.")
    return {
        "id": insight.id,
        "period_start": insight.period_start,
        "period_end": insight.period_end,
        "provider": insight.provider,
        "model": insight.model_name,
        "generated_at": insight.generated_at,
        "source_facts": insight.source_facts,
        "insight": insight.insight_payload,
    }


@router.post("/{connection_id}/insights/generate")
async def generate_ai_insight(
    connection_id: int,
    start_date: date,
    end_date: date,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    connection = await _owned_connection(db, current_user.id, connection_id)
    await enforce_youtube_sync_budget(current_user.id)
    if start_date > end_date:
        raise HTTPException(status_code=422, detail="start_date must be on or before end_date.")
    if not settings.YOUTUBE_DERIVED_METRICS_APPROVED:
        raise HTTPException(status_code=403, detail="AI insights based on YouTube API data are disabled until the YouTube analytics policy amendment is accepted for this API project.")
    if not settings.GEMINI_API_KEY:
        raise HTTPException(
            status_code=503,
            detail="Optional AI insights are not configured. Add GEMINI_API_KEY on the server.",
        )

    now = datetime.now(timezone.utc)
    recent_count = await db.execute(
        select(func.count(YouTubeAIInsight.id)).where(
            YouTubeAIInsight.user_id == current_user.id,
            YouTubeAIInsight.generated_at >= now - timedelta(days=1),
        )
    )
    if int(recent_count.scalar_one() or 0) >= 3:
        raise HTTPException(
            status_code=429,
            detail="AI insight limit reached. You can generate up to three reports per user in 24 hours.",
        )

    await enforce_gemini_budget(current_user.id)
    daily_result = await db.execute(
        select(YouTubeDailyAnalytics).where(
            YouTubeDailyAnalytics.connection_id == connection.id,
            YouTubeDailyAnalytics.user_id == current_user.id,
            YouTubeDailyAnalytics.report_date >= start_date,
            YouTubeDailyAnalytics.report_date <= end_date,
        ).order_by(YouTubeDailyAnalytics.report_date.asc())
    )
    daily_records = daily_result.scalars().all()

    video_result = await db.execute(
        select(YouTubeVideoPeriodMetric).where(
            YouTubeVideoPeriodMetric.connection_id == connection.id,
            YouTubeVideoPeriodMetric.user_id == current_user.id,
            YouTubeVideoPeriodMetric.period_start == start_date,
            YouTubeVideoPeriodMetric.period_end == end_date,
        ).order_by(YouTubeVideoPeriodMetric.views.desc()).limit(50)
    )
    video_records = video_result.scalars().all()
    if not daily_records and not video_records:
        raise HTTPException(
            status_code=404,
            detail="Sync this date range first. AI insights use stored owner-authorized analytics only.",
        )

    def total_if_available(values):
        present = [value for value in values if value is not None]
        return sum(present) if present else None

    gained = total_if_available([item.subscribers_gained for item in daily_records])
    lost = total_if_available([item.subscribers_lost for item in daily_records])
    facts = {
        "period_start": start_date.isoformat(),
        "period_end": end_date.isoformat(),
        "report_timezone": "America/Los_Angeles",
        "daily_reported_days": len(daily_records),
        "views_total_reported": total_if_available([item.views for item in daily_records]),
        "subscriber_metrics_reported_days": sum(
            item.subscribers_gained is not None and item.subscribers_lost is not None
            for item in daily_records
        ),
        "subscribers_gained_total_reported": gained,
        "subscribers_lost_total_reported": lost,
        "net_subscribers_reported": gained - lost if gained is not None and lost is not None else None,
        "top_video_sample_size": len(video_records),
        "top_video_views_statistics": describe([item.views for item in video_records]),
        "top_video_sample": [
            {
                "video_id": item.video_id,
                "views": item.views,
                "likes": item.likes,
                "comments": item.comments,
            }
            for item in video_records[:5]
        ],
        "limitations": [
            "The video sample contains at most the top 50 videos returned for this period.",
            "Posting-time performance data is not present.",
            "Missing dates and metrics are not replaced with zeros.",
            "These reports can lag behind real-time YouTube Studio metrics.",
        ],
    }

    insight = await AIService.get_youtube_analytics_insights(facts)
    record = YouTubeAIInsight(
        user_id=current_user.id,
        connection_id=connection.id,
        period_start=start_date,
        period_end=end_date,
        provider="gemini",
        model_name=settings.GEMINI_MODEL,
        prompt_version="youtube-analytics-v1",
        source_facts=facts,
        insight_payload=insight.model_dump(),
        generated_at=now,
    )
    db.add(record)
    await db.commit()
    await db.refresh(record)
    return {
        "id": record.id,
        "period_start": start_date,
        "period_end": end_date,
        "provider": record.provider,
        "model": record.model_name,
        "generated_at": record.generated_at,
        "source_facts": facts,
        "insight": insight.model_dump(),
        "notice": "This AI request was made only because you explicitly requested it. Provider usage may incur cost.",
    }
