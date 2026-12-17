"""Create append-only security audit event records."""
from alembic import op
import sqlalchemy as sa

revision = "20261217_0002"
down_revision = "20261217_0001"
branch_labels = None
depends_on = None


def upgrade():
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    if not inspector.has_table("security_audit_events"):
        op.create_table(
            "security_audit_events",
            sa.Column("id", sa.Integer(), primary_key=True),
            sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True),
            sa.Column("event_type", sa.String(length=64), nullable=False),
            sa.Column("ip_address", sa.String(length=45), nullable=True),
            sa.Column("user_agent", sa.String(length=512), nullable=True),
            sa.Column("details", sa.JSON(), nullable=True),
            sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        )
    existing_indexes = {item["name"] for item in sa.inspect(bind).get_indexes("security_audit_events")}
    for name, columns in (
        ("ix_security_audit_events_user_id", ["user_id"]),
        ("ix_security_audit_events_event_type", ["event_type"]),
        ("ix_security_audit_events_created_at", ["created_at"]),
    ):
        if name not in existing_indexes:
            op.create_index(name, "security_audit_events", columns)


def downgrade():
    bind = op.get_bind()
    if sa.inspect(bind).has_table("security_audit_events"):
        existing_indexes = {item["name"] for item in sa.inspect(bind).get_indexes("security_audit_events")}
        for name in (
            "ix_security_audit_events_created_at",
            "ix_security_audit_events_event_type",
            "ix_security_audit_events_user_id",
        ):
            if name in existing_indexes:
                op.drop_index(name, table_name="security_audit_events")
        op.drop_table("security_audit_events")
