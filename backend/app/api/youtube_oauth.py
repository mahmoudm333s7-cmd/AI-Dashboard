"""Owner-consented YouTube account linking.

Public channel lookups remain in the Data API router. This router is only for
channels whose owner has completed Google's OAuth consent flow.
"""
from __future__ import annotations

import hashlib
import secrets
import logging
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import RedirectResponse
from sqlalchemy import delete, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.auth import get_current_user
from app.core.config import settings
from app.core.database import get_db
from app.models.models import User, YouTubeOAuthConnection, YouTubeOAuthState, YouTubeChannelMetadata
from app.services.youtube_oauth_service import (
    OAuthProviderError,
    build_authorization_url,
    create_pkce_pair,
    decrypt_token,
    encrypt_token,
    exchange_authorization_code,
    fetch_owned_channels,
    oauth_is_configured,
    revoke_google_token,
)

router = APIRouter(prefix="/oauth/youtube", tags=["YouTube OAuth"])
logger = logging.getLogger(__name__)


def _frontend_result(status: str, *, count: int | None = None) -> RedirectResponse:
    params = f"youtube={status}"
    if count is not None:
        params += f"&channels={count}"
    return RedirectResponse(
        url=f"{settings.FRONTEND_BASE_URL.rstrip('/')}/integrations?{params}",
        status_code=302,
    )


@router.post("/authorize")
async def start_youtube_authorization(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if not oauth_is_configured():
        raise HTTPException(
            status_code=503,
            detail="YouTube OAuth is not configured on the server.",
        )

    now = datetime.now(timezone.utc)
    await db.execute(
        delete(YouTubeOAuthState).where(YouTubeOAuthState.expires_at < now)
    )
    raw_state = secrets.token_urlsafe(32)
    code_verifier, code_challenge = create_pkce_pair()
    db.add(YouTubeOAuthState(
        user_id=current_user.id,
        state_hash=hashlib.sha256(raw_state.encode("utf-8")).hexdigest(),
        code_verifier_encrypted=encrypt_token(code_verifier),
        expires_at=now + timedelta(minutes=10),
    ))
    await db.flush()
    return {
        "authorization_url": build_authorization_url(raw_state, code_challenge),
        "expires_in": 600,
        "scopes": [
            "https://www.googleapis.com/auth/youtube.readonly",
            "https://www.googleapis.com/auth/yt-analytics.readonly",
        ],
    }


@router.get("/callback")
async def youtube_oauth_callback(
    code: str | None = Query(default=None, min_length=1),
    state: str | None = Query(default=None, min_length=20),
    error: str | None = Query(default=None),
    db: AsyncSession = Depends(get_db),
):
    if error:
        return _frontend_result("denied")
    if not code or not state or not oauth_is_configured():
        return _frontend_result("failed")

    state_hash = hashlib.sha256(state.encode("utf-8")).hexdigest()
    result = await db.execute(
        select(YouTubeOAuthState).where(YouTubeOAuthState.state_hash == state_hash)
    )
    state_row = result.scalars().first()
    now = datetime.now(timezone.utc)
    if state_row is None or state_row.consumed_at is not None:
        return _frontend_result("invalid_state")
    expiry = state_row.expires_at
    if expiry.tzinfo is None:
        expiry = expiry.replace(tzinfo=timezone.utc)
    if expiry <= now:
        return _frontend_result("expired_state")
    try:
        code_verifier = decrypt_token(state_row.code_verifier_encrypted)
    except (ValueError, RuntimeError):
        return _frontend_result("invalid_state")

    # Consume state atomically before making any provider request; callbacks are one-time.
    consumed = await db.execute(
        update(YouTubeOAuthState)
        .where(
            YouTubeOAuthState.id == state_row.id,
            YouTubeOAuthState.consumed_at.is_(None),
        )
        .values(consumed_at=now)
    )
    if consumed.rowcount != 1:
        await db.rollback()
        return _frontend_result("invalid_state")
    await db.commit()

    user_result = await db.execute(select(User).where(User.id == state_row.user_id))
    owner = user_result.scalars().first()
    if owner is None or not getattr(owner, "is_active", True):
        return _frontend_result("user_unavailable")

    try:
        token_payload = await exchange_authorization_code(code, code_verifier)
        access_token = token_payload["access_token"]
        channels = await fetch_owned_channels(access_token)
    except OAuthProviderError:
        return _frontend_result("provider_error")

    if not channels:
        return _frontend_result("no_channel")

    scopes = token_payload.get("scope", "")
    granted_scopes = set(scopes.split()) if isinstance(scopes, str) else set()
    required_scopes = {
        "https://www.googleapis.com/auth/youtube.readonly",
        "https://www.googleapis.com/auth/yt-analytics.readonly",
    }
    if granted_scopes and not required_scopes.issubset(granted_scopes):
        return _frontend_result("insufficient_scope")

    refresh_token = token_payload.get("refresh_token")
    try:
        expires_in = max(0, int(token_payload.get("expires_in", 3600)))
    except (TypeError, ValueError):
        expires_in = 3600
    expires_at = now + timedelta(seconds=expires_in)
    saved = 0
    initial_sync_connection_ids: list[int] = []

    for channel in channels:
        channel_id = channel["id"]
        snippet = channel.get("snippet", {})
        published_at = snippet.get("publishedAt")
        try:
            channel_created_at = (
                datetime.fromisoformat(published_at.replace("Z", "+00:00"))
                if published_at else None
            )
        except (TypeError, ValueError):
            channel_created_at = None
        thumbnails = snippet.get("thumbnails") or {}
        thumbnail = (
            (thumbnails.get("high") or thumbnails.get("medium") or thumbnails.get("default") or {}).get("url")
        )
        existing_result = await db.execute(
            select(YouTubeOAuthConnection).where(
                YouTubeOAuthConnection.user_id == owner.id,
                YouTubeOAuthConnection.platform == "youtube",
                YouTubeOAuthConnection.external_account_id == channel_id,
            )
        )
        connection = existing_result.scalars().first()
        encrypted_refresh = encrypt_token(refresh_token) if refresh_token else None
        if connection is None:
            connection = YouTubeOAuthConnection(
                user_id=owner.id,
                platform="youtube",
                external_account_id=channel_id,
                account_name=snippet.get("title", "YouTube channel"),
                account_avatar=thumbnail,
                access_token_encrypted=encrypt_token(access_token),
                refresh_token_encrypted=encrypted_refresh,
                token_expires_at=expires_at,
                granted_scopes=" ".join(sorted(granted_scopes or required_scopes)),
                status="active" if encrypted_refresh else "limited_session",
                reauthorization_required_at=None,
            )
            db.add(connection)
        else:
            connection.account_name = snippet.get("title", connection.account_name)
            connection.account_avatar = thumbnail or connection.account_avatar
            connection.access_token_encrypted = encrypt_token(access_token)
            if encrypted_refresh:
                connection.refresh_token_encrypted = encrypted_refresh
            connection.token_expires_at = expires_at
            connection.granted_scopes = " ".join(sorted(granted_scopes or required_scopes))
            connection.status = (
                "active" if connection.refresh_token_encrypted else "limited_session"
            )
            connection.reauthorization_required_at = None
        await db.flush()
        metadata_result = await db.execute(
            select(YouTubeChannelMetadata).where(
                YouTubeChannelMetadata.connection_id == connection.id,
                YouTubeChannelMetadata.user_id == owner.id,
            )
        )
        channel_metadata = metadata_result.scalars().first()
        if channel_metadata is None:
            db.add(YouTubeChannelMetadata(
                user_id=owner.id,
                connection_id=connection.id,
                channel_created_at=channel_created_at,
                metadata_refreshed_at=datetime.now(timezone.utc),
            ))
        else:
            if channel_created_at is not None:
                channel_metadata.channel_created_at = channel_created_at
            channel_metadata.metadata_refreshed_at = datetime.now(timezone.utc)
        saved += 1
        if connection.status == "active" and connection.refresh_token_encrypted:
            initial_sync_connection_ids.append(connection.id)

    await db.commit()
    # Queue the first report sync immediately; if Redis is temporarily unavailable,
    # the user can still trigger a manual sync from Analytics.
    queued = 0
    from app.workers.youtube_sync_tasks import sync_youtube_channel
    for connection_id in initial_sync_connection_ids:
        try:
            sync_youtube_channel.delay(connection_id)
            queued += 1
        except Exception:
            logger.exception("Could not enqueue initial YouTube sync for connection_id=%s.", connection_id)
    return _frontend_result("connected", count=saved, initial_sync_queued=queued)


@router.get("/connections")
async def list_youtube_connections(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(YouTubeOAuthConnection)
        .where(
            YouTubeOAuthConnection.user_id == current_user.id,
            YouTubeOAuthConnection.platform == "youtube",
        )
        .order_by(YouTubeOAuthConnection.connected_at.desc())
    )
    connections = result.scalars().all()
    connection_ids = [item.id for item in connections]
    metadata_by_connection = {}
    if connection_ids:
        metadata_result = await db.execute(
            select(YouTubeChannelMetadata).where(
                YouTubeChannelMetadata.user_id == current_user.id,
                YouTubeChannelMetadata.connection_id.in_(connection_ids),
            )
        )
        metadata_by_connection = {
            item.connection_id: item for item in metadata_result.scalars().all()
        }

    return [
        {
            "id": item.id,
            "platform": item.platform,
            "external_account_id": item.external_account_id,
            "account_name": item.account_name,
            "account_avatar": item.account_avatar,
            "channel_created_at": metadata_by_connection.get(item.id).channel_created_at if item.id in metadata_by_connection else None,
            "status": item.status,
            "has_refresh_token": bool(item.refresh_token_encrypted),
            "granted_scopes": item.granted_scopes.split() if item.granted_scopes else [],
            "connected_at": item.connected_at,
            "token_expires_at": item.token_expires_at,
            "last_synced_at": metadata_by_connection.get(item.id).last_synced_at if item.id in metadata_by_connection else None,
        }
        for item in connections
    ]


@router.delete("/connections/{connection_id}")
async def disconnect_youtube_connection(
    connection_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(YouTubeOAuthConnection).where(
            YouTubeOAuthConnection.id == connection_id,
            YouTubeOAuthConnection.user_id == current_user.id,
            YouTubeOAuthConnection.platform == "youtube",
        )
    )
    connection = result.scalars().first()
    if connection is None:
        raise HTTPException(status_code=404, detail="YouTube connection not found.")

    token = connection.refresh_token_encrypted or connection.access_token_encrypted
    revoked = False
    if token:
        try:
            revoked = await revoke_google_token(decrypt_token(token))
        except (ValueError, RuntimeError):
            revoked = False

    await db.delete(connection)
    await db.commit()
    return {
        "status": "disconnected",
        "provider_revocation": "confirmed" if revoked else "not_confirmed",
        "message": (
            "Local credentials and stored analytics were deleted. Google revocation was confirmed."
            if revoked
            else "Local credentials and stored analytics were deleted. If needed, revoke the app in your Google Account permissions."
        ),
    }
