"""Redis-backed fixed-window limits for sensitive API routes."""
from __future__ import annotations

import logging
from redis.asyncio import Redis
from redis.exceptions import RedisError
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import JSONResponse, Response

from app.core.config import settings

logger = logging.getLogger(__name__)


class RedisRateLimitMiddleware(BaseHTTPMiddleware):
    """Protect authentication, OAuth, sync and AI endpoints across API replicas."""

    def __init__(self, app):
        super().__init__(app)
        self.redis = Redis.from_url(settings.REDIS_URL, decode_responses=True, socket_timeout=2)

    @staticmethod
    def _policy(method: str, path: str) -> tuple[int, int] | None:
        if method == "POST" and path.endswith("/auth/login"):
            return (8, 60)
        if method == "POST" and path.endswith("/auth/register"):
            return (5, 3600)
        if method == "POST" and path.endswith("/oauth/youtube/authorize"):
            return (10, 3600)
        if method == "POST" and path.endswith("/sync") and "/youtube/analytics/" in path:
            return (5, 3600)
        if method == "POST" and "/ai/" in path:
            return (10, 3600)
        return None

    async def dispatch(self, request: Request, call_next) -> Response:
        if not settings.RATE_LIMIT_ENABLED:
            return await call_next(request)
        policy = self._policy(request.method, request.url.path)
        if policy is None:
            return await call_next(request)
        limit, window = policy
        # Do not trust arbitrary X-Forwarded-For headers; configure trusted proxy
        # handling at the ASGI server/load balancer when deploying behind a proxy.
        client_ip = request.client.host if request.client else "unknown"
        bucket = int(__import__("time").time()) // window
        route_key = "/youtube/analytics/*/sync" if request.url.path.endswith("/sync") else request.url.path\n        key = f"rate-limit:{request.method}:{route_key}:{client_ip}:{bucket}"
        client = Redis.from_url(settings.REDIS_URL, decode_responses=True, socket_timeout=2)
        try:
            async with client.pipeline(transaction=True) as pipe:
                pipe.incr(key)
                pipe.expire(key, window + 2)
                count, _ = await pipe.execute()
        except RedisError:
            logger.exception("Redis rate-limit backend unavailable")
            if settings.RATE_LIMIT_FAIL_CLOSED or settings.APP_ENV.lower() == "production":
                return JSONResponse(status_code=503, content={"detail": "Request protection is temporarily unavailable."})
            return await call_next(request)
        finally:
            await client.aclose()
        if count > limit:
            return JSONResponse(
                status_code=429,
                headers={"Retry-After": str(window)},
                content={"detail": "Too many requests. Please wait before trying again."},
            )
        response = await call_next(request)
        response.headers["X-RateLimit-Limit"] = str(limit)
        response.headers["X-RateLimit-Remaining"] = str(max(0, limit - count))
        return response

    async def __del__(self):
        try:
            await self.redis.aclose()
        except Exception:
            pass
