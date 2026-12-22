from sqlalchemy import text
from sqlmodel import SQLModel, Session, create_engine

DATABASE_URL = "sqlite:///./smart_tile.db"

engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False},                                  
)


def migrate_schema(target_engine=None) -> bool:
    """Safely migrate legacy SQLite databases in place.

    Adds ``shoporder.buyer_id`` (nullable FK to ``businessuser.id``) and its
    index when an older database lacks that column. Idempotent: if the table
    does not exist yet or the column is already present, no changes are made.

    Returns True if a migration was applied, False otherwise.
    """
    active_engine = target_engine or engine
    if active_engine.dialect.name != "sqlite":
        return False

    with active_engine.begin() as conn:
        table_exists = conn.execute(
            text(
                "SELECT 1 FROM sqlite_master "
                "WHERE type='table' AND name='shoporder'"
            )
        ).first()
        if table_exists is None:
            return False

        columns = {
            row[1]
            for row in conn.execute(text("PRAGMA table_info(shoporder)")).all()
        }
        if "buyer_id" in columns:
            return False

        conn.execute(
            text(
                "ALTER TABLE shoporder "
                "ADD COLUMN buyer_id INTEGER REFERENCES businessuser(id)"
            )
        )
        conn.execute(
            text(
                "CREATE INDEX IF NOT EXISTS ix_shoporder_buyer_id "
                "ON shoporder (buyer_id)"
            )
        )
        return True


def create_db_and_tables(target_engine=None) -> None:
    active_engine = target_engine or engine
    SQLModel.metadata.create_all(active_engine)
    migrate_schema(active_engine)


def get_session():
    with Session(engine) as session:
        yield session