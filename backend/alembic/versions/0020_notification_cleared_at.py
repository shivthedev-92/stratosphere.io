"""notifications.cleared_at: "Clear all" in the notifications panel

Revision ID: 0020
Revises: 0019
Create Date: 2026-10-09

Clearing hides a notification instead of deleting it: a delivered reminder
row is still how a Telegram reply finds its task (telegram_message_id), and
deleting a pending one would cancel the reminder. Additive and nullable.
"""

import sqlalchemy as sa

from alembic import op

revision: str = "0020"
down_revision: str | None = "0019"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "notifications", sa.Column("cleared_at", sa.DateTime(timezone=True), nullable=True)
    )


def downgrade() -> None:
    op.drop_column("notifications", "cleared_at")
