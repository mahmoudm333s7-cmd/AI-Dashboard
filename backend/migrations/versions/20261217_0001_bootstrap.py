'''Bootstrap missing mapped tables without altering existing tables.'''
from alembic import op
from app.core.database import Base
from app.models import models  # noqa: F401

revision = '20261217_0001'
down_revision = None
branch_labels = None
depends_on = None

def upgrade():
    Base.metadata.create_all(bind=op.get_bind(), checkfirst=True)

def downgrade():
    # Bootstrap downgrade intentionally does not drop user data.
    pass
