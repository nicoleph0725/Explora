from sqlmodel import Session, SQLModel, create_engine

from config import DATABASE_URL

engine = create_engine(DATABASE_URL, pool_pre_ping=True)


def reset_db():
    """Drop and recreate every table. Development only (see reset_db.py)."""
    import models  # noqa: F401  (registers tables in SQLModel metadata)

    SQLModel.metadata.drop_all(engine)
    SQLModel.metadata.create_all(engine)
    print("Database recreated successfully.")


def get_session():
    with Session(engine) as session:
        yield session
