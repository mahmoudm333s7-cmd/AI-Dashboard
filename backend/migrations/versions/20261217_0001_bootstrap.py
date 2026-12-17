"""Bootstrap the application's initial mapped schema.

This is a frozen initial table set. It creates missing tables without altering
tables already created by earlier development versions. Later schema changes
must use explicit immutable Alembic revisions.
"""
from alembic import op
from app.core.database import Base
from app.models import models  # noqa: F401

revision = "20261217_0001"
down_revision = None
branch_labels = None
depends_on = None

INITIAL_TABLE_NAMES = (
    "users",
    "social_connections",
    "posts_metrics",
    "ai_memories",
    "social_tokens",
    "ai_chat_logs",
    "youtube_oauth_states",
    "youtube_oauth_connections",
    "youtube_channel_metadata",
    "youtube_daily_analytics",
    "youtube_video_period_metrics",
    "youtube_sync_runs",
    "youtube_ai_insights",
)


def upgrade():
    tables = [Base.metadata.tables[name] for name in INITIAL_TABLE_NAMES]
    Base.metadata.create_all(bind=op.get_bind(), tables=tables, checkfirst=True)


def downgrade():
    # Bootstrap downgrade intentionally does not drop user data.
    pass
