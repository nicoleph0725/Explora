"""enable row level security

Revision ID: 0004
Revises: 0003

Supabase exposes every table in the public schema through its auto-generated
REST API (PostgREST), reachable with the project's public anon key. This app
never uses that API: the browser only talks to FastAPI, which connects as the
table owner. Enabling RLS with no policies denies the anon/authenticated API
roles all access, while the backend (table owner) is unaffected.

Any table added later needs RLS enabled in its own migration.
"""
from typing import Sequence, Union

from alembic import op


revision: str = "0004"
down_revision: Union[str, Sequence[str], None] = "0003"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

TABLES = ("users", "journals", "pages", "media_assets", "alembic_version")


def upgrade() -> None:
    if op.get_context().dialect.name != "postgresql":
        return
    for table in TABLES:
        op.execute(f"ALTER TABLE {table} ENABLE ROW LEVEL SECURITY")


def downgrade() -> None:
    if op.get_context().dialect.name != "postgresql":
        return
    for table in TABLES:
        op.execute(f"ALTER TABLE {table} DISABLE ROW LEVEL SECURITY")
