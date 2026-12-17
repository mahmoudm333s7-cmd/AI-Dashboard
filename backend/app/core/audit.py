"""Minimal security audit-event writer. Never store credentials or raw passwords."""
from __future__ import annotations

from fastapi import Request
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.models.models import SecurityAuditEvent


async def record_security_event(
    db: AsyncSession,
    request: Request,
    event_type: str,
    *,
    user_id: int | None = None,
    details: dict | None = None,
) -> None:
    peer_ip = request.client.host if request.client else None
    trusted = {item.strip() for item in settings.TRUSTED_PROXY_IPS.split(",") if item.strip()}
    forwarded = request.headers.get("x-forwarded-for", "").split(",")[0].strip()
    ip_address = forwarded if peer_ip in trusted and forwarded else peer_ip
    user_agent = request.headers.get("user-agent", "")[:512] or None
    db.add(SecurityAuditEvent(
        user_id=user_id,
        event_type=event_type[:64],
        ip_address=ip_address,
        user_agent=user_agent,
        details=details or None,
    ))
