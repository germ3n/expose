"""mark accounts created before e-mail verification existed as verified

Revision ID: 0004
Revises: 0003
Create Date: 2026-10-10 12:00:00.000000
"""
from alembic import op

revision = '0004'
down_revision = '0003'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("UPDATE users SET email_verified_at = created_at WHERE email_verified_at IS NULL")


def downgrade() -> None:
    pass
