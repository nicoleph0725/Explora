"""drop unused columns

Revision ID: 0003
Revises: 0002

Removes columns that no feature reads or writes: users.username and
users.avatar_url, journals.start_date, end_date and is_public, and
pages.background_image_url. Downgrade re-creates them empty.
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
import sqlmodel


revision: str = "0003"
down_revision: Union[str, Sequence[str], None] = "0002"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.drop_index(op.f("ix_users_username"), table_name="users")
    op.drop_column("users", "username")
    op.drop_column("users", "avatar_url")
    op.drop_column("journals", "start_date")
    op.drop_column("journals", "end_date")
    op.drop_column("journals", "is_public")
    op.drop_column("pages", "background_image_url")


def downgrade() -> None:
    op.add_column("pages", sa.Column("background_image_url", sqlmodel.sql.sqltypes.AutoString(), nullable=True))
    op.add_column(
        "journals", sa.Column("is_public", sa.Boolean(), nullable=False, server_default=sa.false())
    )
    op.add_column("journals", sa.Column("end_date", sa.DateTime(), nullable=True))
    op.add_column("journals", sa.Column("start_date", sa.DateTime(), nullable=True))
    op.add_column("users", sa.Column("avatar_url", sqlmodel.sql.sqltypes.AutoString(), nullable=True))
    op.add_column("users", sa.Column("username", sqlmodel.sql.sqltypes.AutoString(), nullable=True))
    op.create_index(op.f("ix_users_username"), "users", ["username"], unique=True)
