"""referral rewards: users.free_exposes_bonus (free exposés on top of the standard allowance) and
users.referral_rewarded_at (set once when the reward for this sign-up was granted)

Revision ID: 0007
Revises: 0006
Create Date: 2026-10-13 02:00:00.000000
"""
import sqlalchemy as sa

from alembic import op

revision = '0007'
down_revision = '0006'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("users", sa.Column("free_exposes_bonus", sa.Integer(), nullable=False, server_default="0"))
    op.add_column("users", sa.Column("referral_rewarded_at", sa.DateTime(), nullable=True))


def downgrade() -> None:
    op.drop_column("users", "referral_rewarded_at")
    op.drop_column("users", "free_exposes_bonus")
