"""Track when YouTube authorization can no longer be verified."""
from alembic import op
import sqlalchemy as sa

revision = "20261220_0004"
down_revision = "20261220_0003"
branch_labels = None
depends_on = None


def upgrade():
    columns = {item["name"] for item in sa.inspect(op.get_bind()).get_columns("youtube_oauth_connections")}
    if "reauthorization_required_at" not in columns:
        op.add_column(
            "youtube_oauth_connections",
            sa.Column("reauthorization_required_at", sa.DateTime(timezone=True), nullable=True),
        )


def downgrade():
    columns = {item["name"] for item in sa.inspect(op.get_bind()).get_columns("youtube_oauth_connections")}
    if "reauthorization_required_at" in columns:
        op.drop_column("youtube_oauth_connections", "reauthorization_required_at")
