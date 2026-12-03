import os
from pathlib import Path
from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import sessionmaker, DeclarativeBase

DB_PATH = Path(__file__).resolve().parents[1] / "parksense.db"
DATABASE_URL = os.getenv("DATABASE_URL", f"sqlite:///{DB_PATH}")
engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {},
)
SessionLocal = sessionmaker(bind=engine, autoflush=False)


class Base(DeclarativeBase):
    pass


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def ensure_columns():
    """Tiny migration: add columns introduced after a database file was first created."""
    wanted = {
        "bookings": {
            "arrived_at": "DATETIME",
            "reassigned_from": "INTEGER",
            "payment_status": "VARCHAR(20) DEFAULT 'pending'",
            "razorpay_order_id": "VARCHAR(100)",
            "razorpay_payment_id": "VARCHAR(100)",
        },
        "occupancy_logs": {"simulated": "BOOLEAN DEFAULT 0"},
    }
    insp = inspect(engine)
    with engine.begin() as conn:
        for table, cols in wanted.items():
            if table not in insp.get_table_names():
                continue
            have = {c["name"] for c in insp.get_columns(table)}
            for name, sql_type in cols.items():
                if name not in have:
                    conn.execute(text(f"ALTER TABLE {table} ADD COLUMN {name} {sql_type}"))

        table_names = set(insp.get_table_names())
        if "whatsapp_notifications" in table_names:
            conn.execute(text("DROP TABLE whatsapp_notifications"))

        if "users" in table_names:
            user_columns = {c["name"] for c in insp.get_columns("users")}
            dialect = engine.dialect.name
            for name in ("whatsapp_phone", "whatsapp_consent"):
                if name in user_columns:
                    if dialect in ("sqlite", "mysql"):
                        conn.execute(text(f"ALTER TABLE users DROP COLUMN {name}"))
