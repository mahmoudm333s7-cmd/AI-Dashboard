"""Public, read-only YouTube channel endpoints."""
from fastapi import APIRouter, Query, Depends
from app.api.auth import get_current_user
from app.core.provider_limits import enforce_youtube_user_budget
from app.models.models import User

from app.services.youtube_service import get_channel, get_channel_videos

router = APIRouter(prefix="/youtube", tags=["YouTube Public Data"])


@router.get("/channel")
async def read_channel(handle: str = Query(..., min_length=3, max_length=40), current_user: User = Depends(get_current_user)):
    """Resolve a public channel handle or channel ID and return public counters."""
    await enforce_youtube_user_budget(current_user.id)
    return await get_channel(handle)


@router.get("/videos")
async def read_channel_videos(
    channel_id: str = Query(..., min_length=24, max_length=24),
    limit: int = Query(10, ge=1, le=50),
    current_user: User = Depends(get_current_user),
):
    """Return recent public uploads and public counters for a channel."""
    return await get_channel_videos(channel_id, limit)
