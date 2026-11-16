"""media asset storage fields

Revision ID: 0002
Revises: 0001

Adds the Supabase Storage path, video duration and video poster (thumbnail)
path to media_assets. The table was unused before this revision, so the
non-null storage_path column can be added without a default.
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
import sqlmodel


revision: str = "0002"
down_revision: Union[str, Sequence[str], None] = "0001"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("media_assets", sa.Column("storage_path", sqlmodel.sql.sqltypes.AutoString(), nullable=False))
    op.add_column("media_assets", sa.Column("duration_seconds", sa.Float(), nullable=True))
    op.add_column("media_assets", sa.Column("thumbnail_path", sqlmodel.sql.sqltypes.AutoString(), nullable=True))
    op.create_unique_constraint("uq_media_assets_storage_path", "media_assets", ["storage_path"])


def downgrade() -> None:
    op.drop_constraint("uq_media_assets_storage_path", "media_assets", type_="unique")
    op.drop_column("media_assets", "thumbnail_path")
    op.drop_column("media_assets", "duration_seconds")
    op.drop_column("media_assets", "storage_path")
