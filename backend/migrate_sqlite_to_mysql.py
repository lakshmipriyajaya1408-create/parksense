import hashlib
from datetime import datetime, timezone
from pathlib import Path

from dotenv import load_dotenv
from sqlalchemy import Column, DateTime, MetaData, String, Table, create_engine, inspect, select


BACKEND_DIR = Path(__file__).resolve().parent
SOURCE_DB = BACKEND_DIR / "parksense.db"
SOURCE_KEY = "parksense-sqlite-v1"

load_dotenv(BACKEND_DIR / ".env")

from app.database import Base, DATABASE_URL, engine as target_engine, ensure_columns
from app import models


def source_fingerprint(path):
    digest = hashlib.sha256()
    with path.open("rb") as source_file:
        for chunk in iter(lambda: source_file.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def insert_preserving_id(connection, table, row, existing_ids):
    payload = {key: value for key, value in row.items() if key in table.c}
    source_id = payload.get("id")
    if source_id in existing_ids:
        payload.pop("id", None)
        result = connection.execute(table.insert().values(**payload))
        new_id = result.inserted_primary_key[0]
    else:
        connection.execute(table.insert().values(**payload))
        new_id = source_id
    existing_ids.add(new_id)
    return new_id


def main():
    if not SOURCE_DB.is_file():
        raise FileNotFoundError(f"SQLite database not found: {SOURCE_DB}")
    if not DATABASE_URL.startswith("mysql+pymysql://"):
        raise RuntimeError("Set DATABASE_URL to a MySQL/PyMySQL URL in backend/.env first.")

    fingerprint = source_fingerprint(SOURCE_DB)
    source_engine = create_engine(f"sqlite:///{SOURCE_DB.as_posix()}")
    source_metadata = MetaData()
    migration_metadata = MetaData()
    migration_runs = Table(
        "data_migration_runs",
        migration_metadata,
        Column("source_key", String(80), primary_key=True),
        Column("fingerprint", String(64), nullable=False),
        Column("completed_at", DateTime, nullable=False),
    )

    Base.metadata.create_all(bind=target_engine)
    ensure_columns()
    migration_metadata.create_all(bind=target_engine)

    source_tables = set(inspect(source_engine).get_table_names())
    required_tables = {table.name for table in Base.metadata.sorted_tables}
    missing = required_tables - source_tables
    if missing:
        raise RuntimeError(f"SQLite database is missing tables: {', '.join(sorted(missing))}")

    with target_engine.begin() as target:
        existing_run = target.execute(
            select(migration_runs.c.fingerprint).where(
                migration_runs.c.source_key == SOURCE_KEY
            )
        ).scalar_one_or_none()
        if existing_run:
            if existing_run == fingerprint:
                print("This SQLite database has already been migrated; no changes made.")
                return
            raise RuntimeError(
                "A previous migration was recorded and the SQLite database has changed. "
                "Refusing to duplicate data."
            )

        with source_engine.connect() as source:
            source_transaction = source.begin()
            try:
                reflected = {
                    name: Table(name, source_metadata, autoload_with=source_engine)
                    for name in required_tables
                }
                target_tables = {table.name: table for table in Base.metadata.sorted_tables}
                existing_ids = {
                    name: set(target.execute(select(table.c.id)).scalars())
                    for name, table in target_tables.items()
                }
                imported = {name: 0 for name in required_tables}
                user_ids = {}
                lot_ids = {}
                slot_ids = {}

                for row in source.execute(select(reflected["users"])).mappings():
                    existing = target.execute(
                        select(target_tables["users"].c.id).where(
                            target_tables["users"].c.email == row["email"]
                        )
                    ).scalar_one_or_none()
                    if existing is not None:
                        user_ids[row["id"]] = existing
                    else:
                        user_ids[row["id"]] = insert_preserving_id(
                            target, target_tables["users"], row, existing_ids["users"]
                        )
                        imported["users"] += 1

                for row in source.execute(select(reflected["parking_lots"])).mappings():
                    table = target_tables["parking_lots"]
                    existing = target.execute(
                        select(table.c.id).where(
                            table.c.name == row["name"],
                            table.c.location == row["location"],
                        )
                    ).scalar_one_or_none()
                    if existing is not None:
                        lot_ids[row["id"]] = existing
                    else:
                        lot_ids[row["id"]] = insert_preserving_id(
                            target, table, row, existing_ids["parking_lots"]
                        )
                        imported["parking_lots"] += 1

                for row in source.execute(select(reflected["slots"])).mappings():
                    table = target_tables["slots"]
                    lot_id = lot_ids[row["lot_id"]]
                    existing = target.execute(
                        select(table.c.id).where(
                            table.c.lot_id == lot_id,
                            table.c.slot_number == row["slot_number"],
                        )
                    ).scalar_one_or_none()
                    if existing is not None:
                        slot_ids[row["id"]] = existing
                    else:
                        slot_row = dict(row)
                        slot_row["lot_id"] = lot_id
                        slot_ids[row["id"]] = insert_preserving_id(
                            target, table, slot_row, existing_ids["slots"]
                        )
                        imported["slots"] += 1

                for row in source.execute(select(reflected["bookings"])).mappings():
                    booking_row = dict(row)
                    booking_row["user_id"] = user_ids[row["user_id"]]
                    booking_row["slot_id"] = slot_ids[row["slot_id"]]
                    if row.get("reassigned_from") is not None:
                        booking_row["reassigned_from"] = slot_ids.get(
                            row["reassigned_from"], row["reassigned_from"]
                        )
                    insert_preserving_id(
                        target, target_tables["bookings"], booking_row, existing_ids["bookings"]
                    )
                    imported["bookings"] += 1

                log_rows = []
                log_table = target_tables["occupancy_logs"]
                for row in source.execute(select(reflected["occupancy_logs"])).mappings():
                    log_row = dict(row)
                    log_row["slot_id"] = slot_ids[row["slot_id"]]
                    source_id = log_row.get("id")
                    if source_id in existing_ids["occupancy_logs"]:
                        payload = {
                            key: value for key, value in log_row.items()
                            if key in log_table.c and key != "id"
                        }
                        result = target.execute(log_table.insert().values(**payload))
                        existing_ids["occupancy_logs"].add(result.inserted_primary_key[0])
                    else:
                        log_rows.append(
                            {key: value for key, value in log_row.items() if key in log_table.c}
                        )
                        existing_ids["occupancy_logs"].add(source_id)
                    imported["occupancy_logs"] += 1
                    if len(log_rows) >= 1000:
                        target.execute(log_table.insert(), log_rows)
                        log_rows.clear()
                if log_rows:
                    target.execute(log_table.insert(), log_rows)

                notification_table = target_tables["notifications"]
                for row in source.execute(select(reflected["notifications"])).mappings():
                    notification_row = dict(row)
                    notification_row["user_id"] = user_ids[row["user_id"]]
                    insert_preserving_id(
                        target,
                        notification_table,
                        notification_row,
                        existing_ids["notifications"],
                    )
                    imported["notifications"] += 1

                target.execute(
                    migration_runs.insert().values(
                        source_key=SOURCE_KEY,
                        fingerprint=fingerprint,
                        completed_at=datetime.now(timezone.utc).replace(tzinfo=None),
                    )
                )
                source_transaction.commit()
            except Exception:
                source_transaction.rollback()
                raise

    print("SQLite data migration completed.")
    for table_name in ("users", "parking_lots", "slots", "bookings", "occupancy_logs", "notifications"):
        print(f"{table_name}: {imported[table_name]} source rows migrated")
    print("Existing MySQL records were preserved; matching users, lots, and slots were reused.")


if __name__ == "__main__":
    main()
