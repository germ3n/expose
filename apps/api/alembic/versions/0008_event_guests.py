"""event planning: event_guests (guest list and RSVP answers of an event, kept apart from the packet data, which
locks with the first download) and exposes.rsvp_token (the public RSVP link, premium)

Revision ID: 0008
Revises: 0007
Create Date: 2026-10-14 12:00:00.000000
"""
import sqlalchemy as sa

from alembic import op

revision = '0008'
down_revision = '0007'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "event_guests",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("expose_id", sa.String(36), sa.ForeignKey("exposes.id", ondelete="CASCADE"), nullable=False),
        sa.Column("name", sa.String(120), nullable=False),
        sa.Column("email", sa.String(254), nullable=True),
        sa.Column("guest_group", sa.String(80), nullable=True),
        sa.Column("plus_ones", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("dietary", sa.String(200), nullable=True),
        sa.Column("rsvp", sa.String(8), nullable=False, server_default="pending"),
        sa.Column("note", sa.String(400), nullable=True),
        sa.Column("source", sa.String(8), nullable=False, server_default="manual"),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), nullable=False),
    )
    op.create_index("ix_event_guests_expose_id", "event_guests", ["expose_id"])
    with op.batch_alter_table("exposes") as batch:
        batch.add_column(sa.Column("rsvp_token", sa.String(43), nullable=True))
        batch.create_unique_constraint("uq_exposes_rsvp_token", ["rsvp_token"])


def downgrade() -> None:
    with op.batch_alter_table("exposes") as batch:
        batch.drop_constraint("uq_exposes_rsvp_token", type_="unique")
        batch.drop_column("rsvp_token")
    op.drop_index("ix_event_guests_expose_id", table_name="event_guests")
    op.drop_table("event_guests")
