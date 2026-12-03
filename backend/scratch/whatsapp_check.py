import os
from dotenv import load_dotenv
from sqlalchemy import create_engine, text

load_dotenv(r"C:/Users/ADMIN/Downloads/parksense-ai-full-v3 (1)/backend/.env")
engine = create_engine(os.environ["DATABASE_URL"])

with engine.connect() as conn:
    count = conn.execute(text("SELECT COUNT(*) FROM whatsapp_notifications")).scalar()
    print("Count:", count)
    rows = conn.execute(
        text(
            "SELECT id, booking_id, event_type, recipient_phone, status, "
            "provider_message_id, error_message, created_at "
            "FROM whatsapp_notifications ORDER BY id DESC LIMIT 5"
        )
    ).fetchall()
    for row in rows:
        print(tuple(row))
