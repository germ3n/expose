"""one free exposé per user: users.free_exposes_used

Revision ID: 0005
Revises: 0004
Create Date: 2026-10-10 18:00:00.000000
"""
import sqlalchemy as sa
from alembic import op

revision = '0005'
down_revision = '0004'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("users", sa.Column("free_exposes_used", sa.Integer(), nullable=False, server_default="0"))
    # accounts that already bought/downloaded an exposé have had their first one
    op.execute(
        "UPDATE users SET free_exposes_used = 1 WHERE id IN "
        "(SELECT user_id FROM exposes WHERE status IN ('purchased', 'downloaded'))"
    )


def downgrade() -> None:
    op.drop_column("users", "free_exposes_used")
