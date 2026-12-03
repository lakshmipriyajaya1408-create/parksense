import sqlite3, os

db_path = r"C:/Users/ADMIN/Downloads/parksense-ai-full-v3 (1)/backend/parksense.db"
conn = sqlite3.connect(db_path)
cur = conn.cursor()
cur.execute("SELECT id, booking_id, event_type, recipient_phone, status, provider_message_id, error_message, created_at FROM whatsapp_notifications ORDER BY id DESC LIMIT 5")
rows = cur.fetchall()
for row in rows:
    print(row)
conn.close()
