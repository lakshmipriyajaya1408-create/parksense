import sqlite3
from pathlib import Path


BACKEND_DIR = Path(__file__).resolve().parent
DATABASE_PATH = BACKEND_DIR / "parksense.db"
OUTPUT_PATH = BACKEND_DIR / "customer_details.sql"


def sql_value(value):
    if value is None:
        return "NULL"
    if isinstance(value, (int, float)):
        return str(value)
    return "'" + str(value).replace("'", "''") + "'"


with sqlite3.connect(DATABASE_PATH) as db:
    cursor = db.cursor()
    cursor.execute(
        """
        SELECT
            u.id,
            u.name,
            u.email,
            u.role,
            b.id,
            b.slot_id,
            s.slot_number,
            pl.name,
            b.start_time,
            b.end_time,
            b.status,
            b.price,
            b.payment_status,
            b.razorpay_order_id,
            b.razorpay_payment_id,
            b.arrived_at,
            b.reassigned_from
        FROM users u
        LEFT JOIN bookings b ON b.user_id = u.id
        LEFT JOIN slots s ON s.id = b.slot_id
        LEFT JOIN parking_lots pl ON pl.id = s.lot_id
        ORDER BY u.id, b.id
        """
    )
    rows = cursor.fetchall()
    cursor.execute("SELECT COUNT(*) FROM users")
    user_count = cursor.fetchone()[0]

sql = """-- ParkSense customer details export
-- Password hashes and authentication secrets are intentionally excluded
-- Generated from parksense.db

CREATE TABLE IF NOT EXISTS customer_details (
  user_id INTEGER,
  customer_name TEXT,
  email TEXT,
  `role` TEXT,
  booking_id INTEGER,
  slot_id INTEGER,
  slot_number TEXT,
  lot_name TEXT,
  start_time TEXT,
  end_time TEXT,
  booking_status TEXT,
  price REAL,
  payment_status TEXT,
  razorpay_order_id TEXT,
  razorpay_payment_id TEXT,
  arrived_at TEXT,
  reassigned_from INTEGER
);

DELETE FROM customer_details;
"""

if rows:
    values = ",\n".join(
        "  (" + ", ".join(sql_value(value) for value in row) + ")"
        for row in rows
    )
    sql += "INSERT INTO customer_details VALUES\n" + values + ";\n"
else:
    sql += "-- No customer rows found.\n"

OUTPUT_PATH.write_text(sql, encoding="utf-8")
print(f"Exported {user_count} users and {len(rows)} customer/booking rows")
print(OUTPUT_PATH)
