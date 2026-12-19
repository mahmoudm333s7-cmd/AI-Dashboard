from sqlalchemy import Column, Integer, BigInteger, String, Boolean, DateTime, Date, ForeignKey, Text, JSON, UniqueConstraint
from sqlalchemy.orm import relationship
from datetime import datetime, timezone
from app.core.database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    full_name = Column(String, nullable=True)
    is_active = Column(Boolean, default=True)
    privacy_policy_accepted_at = Column(DateTime(timezone=True), nullable=True)
    privacy_policy_version = Column(String(32), nullable=True)
    terms_accepted_at = Column(DateTime(timezone=True), nullable=True)
    terms_version = Column(String(32), nullable=True)
    encrypted_ai_api_key = Column(Text, nullable=True)

    connections = relationship("SocialConnection", back_populates="user", cascade="all, delete-orphan")
    metrics = relationship("PostMetric", back_populates="user", cascade="all, delete-orphan")
    tokens = relationship("SocialToken", back_populates="user", cascade="all, delete-orphan")
    chat_logs = relationship("AIChatLog", back_populates="user", cascade="all, delete-orphan")

class SocialConnection(Base):
    __tablename__ = "social_connections"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    platform = Column(String, nullable=False)  # facebook, instagram, linkedin, youtube, gmail
    account_name = Column(String, nullable=True)
    account_avatar = Column(String, nullable=True)
    access_token = Column(String, nullable=False)
    refresh_token = Column(String, nullable=True)
    expires_at = Column(DateTime, nullable=True)
    connected_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    user = relationship("User", back_populates="connections")

class PostMetric(Base):
    __tablename__ = "posts_metrics"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    platform = Column(String, nullable=False)  # facebook, instagram, linkedin, youtube
    post_id = Column(String, nullable=False)
    title = Column(String, nullable=True)
    content_snippet = Column(Text, nullable=True)
    views = Column(Integer, default=0)
    likes = Column(Integer, default=0)
    comments = Column(Integer, default=0)
    shares = Column(Integer, default=0)
    engagement_rate = Column(JSON, nullable=True) # detail metrics
    sentiment = Column(String, default="neutral") # positive, neutral, negative
    published_at = Column(DateTime, nullable=True)
    synced_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    user = relationship("User", back_populates="metrics")

class AIMemory(Base):
    __tablename__ = "ai_memories"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    key = Column(String, nullable=False)  # style, tone, audience, topics, custom
    value = Column(Text, nullable=False)
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))


class SocialToken(Base):
    __tablename__ = "social_tokens"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    platform = Column(String, nullable=False)  # facebook, instagram, linkedin, youtube, gmail
    access_token = Column(String, nullable=False)
    refresh_token = Column(String, nullable=True)
    expires_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    user = relationship("User", back_populates="tokens")

class AIChatLog(Base):
    __tablename__ = "ai_chat_logs"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    timestamp = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    role = Column(String, nullable=False)   # "user" or "assistant"
    content = Column(Text, nullable=False)

    user = relationship("User", back_populates="chat_logs")


class YouTubeOAuthState(Base):
    __tablename__ = "youtube_oauth_states"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    state_hash = Column(String(64), nullable=False, unique=True, index=True)
    code_verifier_encrypted = Column(Text, nullable=False)
    expires_at = Column(DateTime(timezone=True), nullable=False, index=True)
    consumed_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)


class YouTubeOAuthConnection(Base):
    __tablename__ = "youtube_oauth_connections"
    __table_args__ = (
        UniqueConstraint(
            "user_id", "platform", "external_account_id",
            name="uq_youtube_oauth_user_platform_account",
        ),
    )

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    platform = Column(String(32), nullable=False, default="youtube")
    external_account_id = Column(String(128), nullable=False, index=True)
    account_name = Column(String(255), nullable=True)
    account_avatar = Column(Text, nullable=True)
    access_token_encrypted = Column(Text, nullable=False)
    refresh_token_encrypted = Column(Text, nullable=True)
    token_expires_at = Column(DateTime(timezone=True), nullable=True)
    granted_scopes = Column(Text, nullable=False, default="")
    status = Column(String(32), nullable=False, default="active")
    reauthorization_required_at = Column(DateTime(timezone=True), nullable=True)
    connected_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc), nullable=False)





class YouTubeChannelMetadata(Base):
    __tablename__ = "youtube_channel_metadata"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    connection_id = Column(Integer, ForeignKey("youtube_oauth_connections.id", ondelete="CASCADE"), nullable=False, unique=True, index=True)
    channel_created_at = Column(DateTime(timezone=True), nullable=True)
    last_synced_at = Column(DateTime(timezone=True), nullable=True)
    metadata_refreshed_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=lambda: datetime.now(timezone.utc))


class YouTubeDailyAnalytics(Base):
    __tablename__ = "youtube_daily_analytics"
    __table_args__ = (
        UniqueConstraint("connection_id", "report_date", name="uq_youtube_daily_connection_date"),
    )

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    connection_id = Column(Integer, ForeignKey("youtube_oauth_connections.id", ondelete="CASCADE"), nullable=False, index=True)
    report_date = Column(Date, nullable=False, index=True)
    views = Column(BigInteger, nullable=True)
    subscribers_gained = Column(BigInteger, nullable=True)
    subscribers_lost = Column(BigInteger, nullable=True)
    report_timezone = Column(String(64), nullable=False, default="America/Los_Angeles")
    fetched_at = Column(DateTime(timezone=True), nullable=False, default=lambda: datetime.now(timezone.utc))


class YouTubeVideoPeriodMetric(Base):
    __tablename__ = "youtube_video_period_metrics"
    __table_args__ = (
        UniqueConstraint(
            "connection_id", "video_id", "period_start", "period_end",
            name="uq_youtube_video_period",
        ),
    )

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    connection_id = Column(Integer, ForeignKey("youtube_oauth_connections.id", ondelete="CASCADE"), nullable=False, index=True)
    video_id = Column(String(64), nullable=False, index=True)
    title = Column(String(500), nullable=True)
    thumbnail_url = Column(Text, nullable=True)
    period_start = Column(Date, nullable=False)
    period_end = Column(Date, nullable=False)
    views = Column(BigInteger, nullable=True)
    likes = Column(BigInteger, nullable=True)
    comments = Column(BigInteger, nullable=True)
    fetched_at = Column(DateTime(timezone=True), nullable=False, default=lambda: datetime.now(timezone.utc))


class YouTubeSyncRun(Base):
    __tablename__ = "youtube_sync_runs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    connection_id = Column(Integer, ForeignKey("youtube_oauth_connections.id", ondelete="CASCADE"), nullable=False, index=True)
    requested_start_date = Column(Date, nullable=False)
    requested_end_date = Column(Date, nullable=False)
    status = Column(String(24), nullable=False, default="running")
    daily_rows_upserted = Column(Integer, nullable=False, default=0)
    video_rows_upserted = Column(Integer, nullable=False, default=0)
    error_code = Column(String(64), nullable=True)
    started_at = Column(DateTime(timezone=True), nullable=False, default=lambda: datetime.now(timezone.utc))
    completed_at = Column(DateTime(timezone=True), nullable=True)


class YouTubeAIInsight(Base):
    __tablename__ = "youtube_ai_insights"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    connection_id = Column(Integer, ForeignKey("youtube_oauth_connections.id", ondelete="CASCADE"), nullable=False, index=True)
    period_start = Column(Date, nullable=False)
    period_end = Column(Date, nullable=False)
    provider = Column(String(32), nullable=False, default="gemini")
    model_name = Column(String(128), nullable=False)
    prompt_version = Column(String(32), nullable=False, default="youtube-analytics-v1")
    source_facts = Column(JSON, nullable=False)
    insight_payload = Column(JSON, nullable=False)
    generated_at = Column(DateTime(timezone=True), nullable=False, default=lambda: datetime.now(timezone.utc))


class SecurityAuditEvent(Base):
    __tablename__ = "security_audit_events"

    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    event_type = Column(String(64), nullable=False, index=True)
    ip_address = Column(String(45), nullable=True)
    user_agent = Column(String(512), nullable=True)
    details = Column(JSON, nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=lambda: datetime.now(timezone.utc), index=True)
