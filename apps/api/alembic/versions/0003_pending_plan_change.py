"""pending plan change (downgrade at the end of the period)

Revision ID: 0003
Revises: 0002
Create Date: 2026-10-09 16:00:00.000000
"""
import sqlalchemy as sa

from alembic import op

revision = '0003'
down_revision = '0002'
branch_labels = None
depends_on = None


def upgrade() -> None:
    with op.batch_alter_table('subscriptions') as batch:
        batch.add_column(sa.Column('pending_plan_id', sa.String(length=36), nullable=True))
        batch.add_column(sa.Column('pending_interval', sa.String(length=8), nullable=True))
        batch.create_foreign_key('fk_subscriptions_pending_plan', 'plans', ['pending_plan_id'], ['id'])


def downgrade() -> None:
    with op.batch_alter_table('subscriptions') as batch:
        batch.drop_constraint('fk_subscriptions_pending_plan', type_='foreignkey')
        batch.drop_column('pending_interval')
        batch.drop_column('pending_plan_id')
