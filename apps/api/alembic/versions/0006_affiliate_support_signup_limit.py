"""affiliate codes (users.affiliate_code / referred_by), support messages, sign-up log per IP

Revision ID: 0006
Revises: 0005
Create Date: 2026-10-12 12:00:00.000000
"""
import sqlalchemy as sa

from alembic import op

revision = '0006'
down_revision = '0005'
branch_labels = None
depends_on = None


def upgrade() -> None:
    with op.batch_alter_table('users') as batch:
        batch.add_column(sa.Column('affiliate_code', sa.String(length=16), nullable=True))
        batch.add_column(sa.Column('referred_by', sa.String(length=36), nullable=True))
        batch.create_unique_constraint('uq_users_affiliate_code', ['affiliate_code'])
        batch.create_index('ix_users_referred_by', ['referred_by'], unique=False)
        batch.create_foreign_key('fk_users_referred_by', 'users', ['referred_by'], ['id'], ondelete='SET NULL')
    op.create_table('support_messages',
    sa.Column('id', sa.String(length=36), nullable=False),
    sa.Column('user_id', sa.String(length=36), nullable=True),
    sa.Column('name', sa.String(length=255), nullable=True),
    sa.Column('email', sa.String(length=255), nullable=False),
    sa.Column('topic', sa.String(length=32), nullable=False),
    sa.Column('message', sa.Text(), nullable=False),
    sa.Column('locale', sa.String(length=2), nullable=False),
    sa.Column('created_at', sa.DateTime(), nullable=False),
    sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_support_messages_user_id'), 'support_messages', ['user_id'], unique=False)
    op.create_index(op.f('ix_support_messages_created_at'), 'support_messages', ['created_at'], unique=False)
    op.create_table('signup_events',
    sa.Column('id', sa.String(length=36), nullable=False),
    sa.Column('ip_hash', sa.String(length=64), nullable=False),
    sa.Column('created_at', sa.DateTime(), nullable=False),
    sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_signup_events_ip_created', 'signup_events', ['ip_hash', 'created_at'], unique=False)


def downgrade() -> None:
    op.drop_index('ix_signup_events_ip_created', table_name='signup_events')
    op.drop_table('signup_events')
    op.drop_index(op.f('ix_support_messages_created_at'), table_name='support_messages')
    op.drop_index(op.f('ix_support_messages_user_id'), table_name='support_messages')
    op.drop_table('support_messages')
    with op.batch_alter_table('users') as batch:
        batch.drop_constraint('fk_users_referred_by', type_='foreignkey')
        batch.drop_index('ix_users_referred_by')
        batch.drop_constraint('uq_users_affiliate_code', type_='unique')
        batch.drop_column('referred_by')
        batch.drop_column('affiliate_code')
