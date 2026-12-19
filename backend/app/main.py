from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.rate_limit import RedisRateLimitMiddleware

from app.api import auth, ai, social, youtube, youtube_oauth, youtube_analytics
from app.core.config import settings
from app.core.database import Base, engine
from app.models.models import (
    User,
    SocialConnection,
    PostMetric,
    AIMemory,
    SocialToken,
    AIChatLog,
    YouTubeOAuthState,
    YouTubeOAuthConnection,
    YouTubeChannelMetadata,
    YouTubeDailyAnalytics,
    YouTubeVideoPeriodMetric,
    YouTubeSyncRun,
    YouTubeAIInsight,
    SecurityAuditEvent,
)

app = FastAPI(title="NextTake API", version="0.3.0")
app.add_middleware(RedisRateLimitMiddleware)

# Never use a wildcard origin with credentialed requests. Configure the exact
# frontend origins through BACKEND_CORS_ORIGINS in the backend environment.
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.BACKEND_CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "X-CSRF-Token"],
)


@app.on_event("startup")
async def on_startup():
    if settings.AUTO_CREATE_DB_SCHEMA:
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)


app.include_router(auth.router, prefix="/api/v1")
app.include_router(ai.router, prefix="/api/v1")
app.include_router(social.router, prefix="/api/v1")
app.include_router(youtube.router, prefix="/api/v1")
app.include_router(youtube_oauth.router, prefix="/api/v1")
app.include_router(youtube_analytics.router, prefix="/api/v1")


@app.get("/")
async def root():
    return {"message": "NextTake API is running", "version": "0.3.0"}


@app.get("/api/v1/health")
async def api_health():
    return {"status": "ok", "service": "nexttake-api", "version": "0.3.0"}
