"""events.label_every_day: show a multi-day event's name on every day (not with label_vertical)

Revision ID: 0030
Revises: 0029
Create Date: 2026-12-28
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0030"
down_revision: str | None = "0029"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "events",
        sa.Column("label_every_day", sa.Boolean(), server_default=sa.text("false"), nullable=False),
    )
    op.create_check_constraint(
        op.f("ck_events_label_exclusive"), "events", "not (label_vertical and label_every_day)"
    )


def downgrade() -> None:
    op.drop_constraint(op.f("ck_events_label_exclusive"), "events", type_="check")
    op.drop_column("events", "label_every_day")
