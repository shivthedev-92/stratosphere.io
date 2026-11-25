"""remove the Telegram integration: drop its columns

Revision ID: 0021
Revises: 0020
Create Date: 2026-11-25

Telegram reminders and the interactive bot are gone. This drops the columns
added for them in 0013 and 0019 (users.timezone from 0019 stays: the web app
still reports it). Linked chat ids and bot state are deleted; downgrade only
re-creates empty columns.
"""

import sqlalchemy as sa

from alembic import op

revision: str = "0021"
down_revision: str | None = "0020"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.drop_column("notifications", "telegram_message_id")
    op.drop_column("notifications", "telegram_sent_at")
    op.drop_constraint("uq_users_telegram_chat_id", "users", type_="unique")
    op.drop_column("users", "telegram_chat_id")
    op.drop_column("users", "telegram_linked_at")
    op.drop_column("users", "telegram_link_token_hash")
    op.drop_column("users", "telegram_link_expires_at")
    op.drop_column("users", "telegram_pending")
    op.drop_column("users", "telegram_pending_text")
    op.drop_column("users", "telegram_pending_expires_at")


def downgrade() -> None:
    op.add_column(
        "users", sa.Column("telegram_pending_expires_at", sa.DateTime(timezone=True), nullable=True)
    )
    op.add_column("users", sa.Column("telegram_pending_text", sa.Text(), nullable=True))
    op.add_column("users", sa.Column("telegram_pending", sa.String(80), nullable=True))
    op.add_column(
        "users", sa.Column("telegram_link_expires_at", sa.DateTime(timezone=True), nullable=True)
    )
    op.add_column("users", sa.Column("telegram_link_token_hash", sa.String(), nullable=True))
    op.add_column(
        "users", sa.Column("telegram_linked_at", sa.DateTime(timezone=True), nullable=True)
    )
    op.add_column("users", sa.Column("telegram_chat_id", sa.BigInteger(), nullable=True))
    op.create_unique_constraint("uq_users_telegram_chat_id", "users", ["telegram_chat_id"])
    op.add_column(
        "notifications", sa.Column("telegram_sent_at", sa.DateTime(timezone=True), nullable=True)
    )
    op.add_column(
        "notifications", sa.Column("telegram_message_id", sa.BigInteger(), nullable=True)
    )
