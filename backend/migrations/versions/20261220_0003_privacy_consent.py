"""Record the privacy-policy version accepted at account registration."""
from alembic import op
import sqlalchemy as sa

revision = "20261220_0003"
down_revision = "20261217_0002"
branch_labels = None
depends_on = None


def upgrade():
    bind = op.get_bind()
    columns = {item["name"] for item in sa.inspect(bind).get_columns("users")}
    if "privacy_policy_accepted_at" not in columns:
        op.add_column("users", sa.Column("privacy_policy_accepted_at", sa.DateTime(timezone=True), nullable=True))
    if "privacy_policy_version" not in columns:
        op.add_column("users", sa.Column("privacy_policy_version", sa.String(length=32), nullable=True))
    if "terms_accepted_at" not in columns:
        op.add_column("users", sa.Column("terms_accepted_at", sa.DateTime(timezone=True), nullable=True))
    if "terms_version" not in columns:
        op.add_column("users", sa.Column("terms_version", sa.String(length=32), nullable=True))


def downgrade():
    bind = op.get_bind()
    columns = {item["name"] for item in sa.inspect(bind).get_columns("users")}
    if "terms_version" in columns:
        op.drop_column("users", "terms_version")
    if "terms_accepted_at" in columns:
        op.drop_column("users", "terms_accepted_at")
    if "privacy_policy_version" in columns:
        op.drop_column("users", "privacy_policy_version")
    if "privacy_policy_accepted_at" in columns:
        op.drop_column("users", "privacy_policy_accepted_at")
