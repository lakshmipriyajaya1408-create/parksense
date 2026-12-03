import hashlib
import hmac
import os
from datetime import datetime, timedelta, timezone

import httpx
from dotenv import load_dotenv

load_dotenv(r"C:/Users/ADMIN/Downloads/parksense-ai-full-v3 (1)/backend/.env")

# --------------------------------------------------------------
# ⚙️  CONFIGURE THESE VALUES BEFORE RUNNING THE SCRIPT
# --------------------------------------------------------------
BASE_URL = "http://127.0.0.1:8000"          # backend address
SLOT_ID = 5                                 # <-- vacant slot ID from list_vacant_slots.py
WHATSAPP_PHONE = "YOUR_WHATSAPP_PHONE"      # <-- the number you want the message sent to
# --------------------------------------------------------------

now = datetime.now(timezone.utc)
start = now + timedelta(minutes=10)   # booking starts 10 min from now
end = start + timedelta(hours=1)      # 1-hour duration

order_payload = {
    "slot_id": SLOT_ID,
    "start_time": start.isoformat(),
    "end_time": end.isoformat(),
    "whatsapp_phone": WHATSAPP_PHONE,
    "whatsapp_consent": True,
}

with httpx.Client(timeout=30.0) as client:
    order_resp = client.post(f"{BASE_URL}/bookings/payment/order", json=order_payload)
    print("Order Status:", order_resp.status_code)
    order_data = order_resp.json()
    print("Order JSON:", order_data)
    if order_resp.status_code != 200:
        raise SystemExit(1)

    order_id = order_data["razorpay_order_id"]
    booking_id = order_data["booking"]["id"]
    payment_id = f"pay_test_{booking_id}"
    key_secret = os.environ["RAZORPAY_KEY_SECRET"].strip().encode("utf-8")
    signature = hmac.new(
        key_secret,
        f"{order_id}|{payment_id}".encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()

    verify_payload = {
        "booking_id": booking_id,
        "razorpay_order_id": order_id,
        "razorpay_payment_id": payment_id,
        "razorpay_signature": signature,
    }
    verify_resp = client.post(f"{BASE_URL}/bookings/payment/verify", json=verify_payload)
    print("Verify Status:", verify_resp.status_code)
    try:
        print("Verify JSON:", verify_resp.json())
    except Exception:
        print("Raw verify response:", verify_resp.text)
