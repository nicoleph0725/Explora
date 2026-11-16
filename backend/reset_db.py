"""Drops and recreates every table, then marks the schema as up to date for Alembic.

Development only: this deletes all data.
"""
from alembic import command
from alembic.config import Config

from database import reset_db

if __name__ == "__main__":
    print("Resetting database tables...")
    reset_db()
    command.stamp(Config("alembic.ini"), "head")
