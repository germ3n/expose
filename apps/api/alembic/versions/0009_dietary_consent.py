"""event_guests.dietary_consent_at: when a guest gave explicit consent (Art. 9 GDPR) to store their dietary needs
on the RSVP page

Revision ID: 0009
Revises: 0008
Create Date: 2026-10-14 13:00:00.000000
"""
import sqlalchemy as sa

from alembic import op

revision = '0009'
down_revision = '0008'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("event_guests", sa.Column("dietary_consent_at", sa.DateTime(), nullable=True))


def downgrade() -> None:
    with op.batch_alter_table("event_guests") as batch:
        batch.drop_column("dietary_consent_at")
