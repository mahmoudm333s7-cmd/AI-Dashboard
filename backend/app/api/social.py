"""Social connections and stored post metrics.

Phase 1: the fake connect flow is gone. It used to write
``access_token="mock-oauth-token-123456"`` and then generate random posts with
``random.randint`` so the charts looked alive. Real connections arrive with the
YouTube integration (public data in Phase 3, OAuth in Phase 6), so this router
only reads and deletes what actually exists in the database.
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from typing import List, Optional

from app.core.database import get_db
from app.api.auth import get_current_user
from app.models.models import User, SocialConnection, PostMetric
from app.schemas.schemas import SocialConnectionOut, PostMetricOut

router = APIRouter(prefix="/social", tags=["Social Accounts & Analytics"])


@router.get("/connections", response_model=List[SocialConnectionOut])
async def get_connections(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(SocialConnection).filter(SocialConnection.user_id == current_user.id)
    )
    return result.scalars().all()


@router.delete("/disconnect/{platform}")
async def disconnect_social_account(
    platform: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    platform = platform.lower()
    result = await db.execute(
        select(SocialConnection).filter(
            SocialConnection.user_id == current_user.id,
            SocialConnection.platform == platform,
        )
    )
    conn = result.scalars().first()
    if not conn:
        raise HTTPException(status_code=404, detail="Integration not found.")

    await db.delete(conn)

    metrics_result = await db.execute(
        select(PostMetric).filter(
            PostMetric.user_id == current_user.id,
            PostMetric.platform == platform,
        )
    )
    for metric in metrics_result.scalars().all():
        await db.delete(metric)

    return {"status": "success", "message": f"Successfully disconnected {platform}"}


@router.get("/metrics", response_model=List[PostMetricOut])
async def get_post_metrics(
    platform: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    query = select(PostMetric).filter(PostMetric.user_id == current_user.id)
    if platform:
        query = query.filter(PostMetric.platform == platform.lower())

    result = await db.execute(query.order_by(PostMetric.published_at.desc()))
    return result.scalars().all()
