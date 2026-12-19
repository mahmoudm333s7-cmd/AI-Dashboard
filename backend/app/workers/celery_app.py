"""Celery application and periodic schedule.

Run one or more workers with:
  celery -A app.workers.celery_app:celery_app worker --loglevel=INFO
Run a single Beat scheduler with:
  celery -A app.workers.celery_app:celery_app beat --loglevel=INFO
"""
from celery import Celery
from celery.schedules import crontab

from app.core.config import settings

celery_app = Celery(
    "ai_dashboard",
    broker=settings.REDIS_URL,
    backend=settings.REDIS_URL,
    include=["app.workers.youtube_sync_tasks"],
)
celery_app.conf.update(
    timezone="UTC",
    enable_utc=True,
    task_acks_late=True,
    task_reject_on_worker_lost=True,
    worker_prefetch_multiplier=1,
    task_track_started=True,
    broker_connection_retry_on_startup=True,
    beat_schedule={
        "purge-expired-security-audit-events": {
            "task": "app.workers.youtube_sync_tasks.purge_expired_security_audit_events",
            "schedule": crontab(minute=30, hour=3),
        },
        "purge-unverified-youtube-data": {
            "task": "app.workers.youtube_sync_tasks.purge_unverified_youtube_data",
            "schedule": crontab(minute=45, hour=3),
        },
        "sync-youtube-owner-analytics": {
            "task": "app.workers.youtube_sync_tasks.sync_all_youtube_channels",
            "schedule": crontab(minute=0, hour=f"*/{max(1, min(settings.YOUTUBE_SYNC_INTERVAL_HOURS, 24))}"),
        },
    },
)
