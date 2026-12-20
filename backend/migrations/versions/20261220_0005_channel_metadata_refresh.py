"""Track last refresh of YouTube channel metadata."""
from alembic import op
import sqlalchemy as sa

revision = "20261220_0005"
down_revision = "20261220_0004"
branch_labels = None
depends_on = None


def upgrade():
    columns = {item["name"] for item in sa.inspect(op.get_bind()).get_columns("youtube_channel_metadata")}
    if "metadata_refreshed_at" not in columns:
        op.add_column(
            "youtube_channel_metadata",
            sa.Column("metadata_refreshed_at", sa.DateTime(timezone=True), nullable=True),
        )


def downgrade():
    columns = {item["name"] for item in sa.inspect(op.get_bind()).get_columns("youtube_channel_metadata")}
    if "metadata_refreshed_at" in columns:
        op.drop_column("youtube_channel_metadata", "metadata_refreshed_at")
