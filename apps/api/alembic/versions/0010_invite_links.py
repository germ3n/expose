"""invite links: operator-created codes that grant a free period of a plan, and who redeemed them

Revision ID: 0010
Revises: 0009
Create Date: 2026-10-21 12:00:00.000000
"""
import sqlalchemy as sa

from alembic import op

revision = '0010'
down_revision = '0009'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "invite_links",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("code", sa.String(16), nullable=False, unique=True),
        sa.Column("plan_id", sa.String(36), sa.ForeignKey("plans.id"), nullable=False),
        sa.Column("duration_days", sa.Integer(), nullable=False),
        sa.Column("max_redemptions", sa.Integer(), nullable=True),
        sa.Column("redeemed_count", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("expires_at", sa.DateTime(), nullable=False),
        sa.Column("note", sa.String(255), nullable=True),
        sa.Column("created_by", sa.String(64), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=False),
    )
    op.create_table(
        "invite_redemptions",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("invite_link_id", sa.String(36), sa.ForeignKey("invite_links.id", ondelete="CASCADE"), nullable=False),
        sa.Column("user_id", sa.String(36), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.UniqueConstraint("invite_link_id", "user_id", name="uq_invite_redemption"),
    )
    op.create_index("ix_invite_redemptions_invite_link_id", "invite_redemptions", ["invite_link_id"])
    op.create_index("ix_invite_redemptions_user_id", "invite_redemptions", ["user_id"])


def downgrade() -> None:
    op.drop_index("ix_invite_redemptions_user_id", table_name="invite_redemptions")
    op.drop_index("ix_invite_redemptions_invite_link_id", table_name="invite_redemptions")
    op.drop_table("invite_redemptions")
    op.drop_table("invite_links")
