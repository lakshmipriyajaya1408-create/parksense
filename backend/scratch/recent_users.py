import os
from dotenv import load_dotenv
from sqlalchemy import create_engine, text

load_dotenv(r"C:/Users/ADMIN/Downloads/parksense-ai-full-v3 (1)/backend/.env")
engine = create_engine(os.environ["DATABASE_URL"])

with engine.connect() as conn:
    rows = conn.execute(
        text("SELECT id, whatsapp_phone, whatsapp_consent FROM users ORDER BY id DESC LIMIT 5")
    ).fetchall()
    print("Recent users (id, phone, consent):")
    for row in rows:
        print(tuple(row))
