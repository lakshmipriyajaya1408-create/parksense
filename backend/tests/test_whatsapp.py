import hashlib
import hmac
import json
from datetime import datetime, timedelta, timezone

import pytest

from .conftest import login
from app import models
from app.database import SessionLocal
from app import whatsapp


class FakeMetaResponse:
    def __init__(self, status_code):
        self.is_error = status_code >= 400
        self.text = '{"error":{"message":"template rejected"}}'
        self.status_code = status_code

    def json(self):
        return {"messages": [{"id": "wamid.test-message"}]}


class FakeMetaClient:
    response_status = 200
    requests = []

    def __init__(self, *args, **kwargs):
        pass

    async def __aenter__(self):
        return self

    async def __aexit__(self, *args):
        return False

    async def post(self, url, *, json, headers):
        self.requests.append({"url": url, "payload": json, "headers": headers})
        return FakeMetaResponse(self.response_status)


@pytest.mark.parametrize(
    ("provider_status", "expected_status"),
    [(200, "sent"), (400, "failed")],
)
def test_verified_payment_sends_whatsapp_and_returns_secure_pass(
    client, monkeypatch, provider_status, expected_status
):
    headers = login(client, "whatsapp-customer@example.com")
    monkeypatch.setenv("RAZORPAY_KEY_ID", "rzp_test_id")
    monkeypatch.setenv("RAZORPAY_KEY_SECRET", "test-secret")
    monkeypatch.setenv("WHATSAPP_ACCESS_TOKEN", "test-access-token")
    monkeypatch.setenv("WHATSAPP_PHONE_NUMBER_ID", "123456789")
    monkeypatch.setenv("WHATSAPP_GRAPH_API_VERSION", "v23.0")
    monkeypatch.setenv("WHATSAPP_PUBLIC_BASE_URL", "https://api.example.test")
    monkeypatch.setattr(FakeMetaClient, "response_status", provider_status)
    monkeypatch.setattr(FakeMetaClient, "requests", [])
    monkeypatch.setattr(whatsapp.httpx, "AsyncClient", FakeMetaClient)

    now = datetime.now(timezone.utc)
    with SessionLocal() as db:
        user = db.query(models.User).filter_by(email="whatsapp-customer@example.com").one()
        user.whatsapp_phone = "+919876543210"
        user.whatsapp_consent = True
        booking = models.Booking(
            user_id=user.id,
            slot_id=1,
            start_time=now + timedelta(minutes=5),
            end_time=now + timedelta(hours=2),
            status="pending",
            payment_status="pending",
            price=45.0,
            razorpay_order_id="order_test",
        )
        db.add(booking)
        db.commit()
        booking_id = booking.id

    payment_id = "pay_test"
    signature = hmac.new(
        b"test-secret",
        f"order_test|{payment_id}".encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()
    response = client.post(
        "/bookings/payment/verify",
        headers=headers,
        json={
            "booking_id": booking_id,
            "razorpay_order_id": "order_test",
            "razorpay_payment_id": payment_id,
            "razorpay_signature": signature,
        },
    )

    assert response.status_code == 200
    result = response.json()
    assert result["payment_status"] == "paid"
    assert result["whatsapp_status"] == expected_status
    assert result["parking_pass_url"].startswith("https://api.example.test/bookings/pass/")
    message = FakeMetaClient.requests[0]["payload"]
    assert message["to"] == "919876543210"
    assert message["template"]["name"] == "parksense_booking_confirmed"
    assert len(message["template"]["components"][0]["parameters"]) == 8
    assert message["template"]["components"][0]["parameters"][-1]["text"] == result["parking_pass_url"]

    with SessionLocal() as db:
        booking = db.get(models.Booking, booking_id)
        notification = db.query(models.WhatsAppNotification).filter_by(booking_id=booking_id).one()
        token = db.query(models.ParkingPassToken).filter_by(booking_id=booking_id).one()
        assert booking.status == "active"
        assert booking.payment_status == "paid"
        assert notification.status == expected_status
        assert result["parking_pass_url"].rsplit("/", 1)[-1] not in token.token_hash

    token_text = result["parking_pass_url"].rsplit("/", 1)[-1]
    assert client.get(f"/bookings/pass/{token_text}").status_code == 200
    qr = client.get(f"/bookings/pass/{token_text}/qr")
    assert qr.status_code == 200
    assert "image/svg+xml" in qr.headers["content-type"]


def test_whatsapp_requires_country_code_and_respects_opt_in(client):
    headers = login(client, "whatsapp-validation@example.com")
    now = datetime.now(timezone.utc)
    window = {
        "slot_id": 1,
        "start_time": (now + timedelta(hours=1)).isoformat(),
        "end_time": (now + timedelta(hours=2)).isoformat(),
        "whatsapp_phone": "9876543210",
        "whatsapp_consent": True,
    }
    assert client.post("/bookings", json=window, headers=headers).status_code == 422

    window["whatsapp_phone"] = "+919876543210"
    booking = client.post("/bookings", json=window, headers=headers)
    assert booking.status_code == 201
    status = client.get(
        f"/bookings/{booking.json()['id']}/whatsapp-status",
        headers=headers,
    )
    assert status.status_code == 200
    assert status.json()["opted_in"] is True
    assert status.json()["status"] == "not_sent"


def test_meta_webhook_verifies_token_and_updates_delivery_state(client, monkeypatch):
    monkeypatch.setenv("WHATSAPP_APP_SECRET", "webhook-secret")
    monkeypatch.setenv("WHATSAPP_WEBHOOK_VERIFY_TOKEN", "verify-me")
    assert client.get(
        "/whatsapp/webhook",
        params={
            "hub.mode": "subscribe",
            "hub.verify_token": "verify-me",
            "hub.challenge": "challenge-value",
        },
    ).text == "challenge-value"

    headers = login(client, "whatsapp-webhook@example.com")
    with SessionLocal() as db:
        user = db.query(models.User).filter_by(email="whatsapp-webhook@example.com").one()
        booking = models.Booking(
            user_id=user.id,
            slot_id=1,
            start_time=datetime.now(timezone.utc),
            end_time=datetime.now(timezone.utc) + timedelta(hours=1),
            status="active",
            payment_status="paid",
            price=20.0,
        )
        db.add(booking)
        db.flush()
        db.add(models.WhatsAppNotification(
            booking_id=booking.id,
            user_id=user.id,
            event_type="booking_confirmed",
            recipient_phone="919876543210",
            template_name="parksense_booking_confirmed",
            provider_message_id="wamid.delivery-test",
            status="sent",
        ))
        db.commit()
        booking_id = booking.id

    payload = {
        "entry": [{
            "changes": [{
                "value": {
                    "statuses": [{
                        "id": "wamid.delivery-test",
                        "status": "delivered",
                        "timestamp": "123",
                    }],
                },
            }],
        }],
    }
    body = json.dumps(payload).encode("utf-8")
    signature = hmac.new(b"webhook-secret", body, hashlib.sha256).hexdigest()
    result = client.post(
        "/whatsapp/webhook",
        content=body,
        headers={"X-Hub-Signature-256": f"sha256={signature}", "Content-Type": "application/json"},
    )
    assert result.status_code == 200
    assert result.json()["updated"] == 1
    admin = login(client, "admin@t.com", register=False)
    history = client.get("/admin/whatsapp-notifications", headers=admin)
    assert history.status_code == 200
    item = next(row for row in history.json() if row["booking_id"] == booking_id)
    assert item["status"] == "delivered"
    assert item["recipient_phone"] == "***3210"


def test_profile_update_validates_and_saves_whatsapp_preferences(client):
    headers = login(client, "whatsapp-profile@example.com")

    bad_opt_in = client.patch(
        "/auth/me",
        headers=headers,
        json={"name": "Driver", "email": "whatsapp-profile@example.com", "whatsapp_consent": True},
    )
    assert bad_opt_in.status_code == 422

    bad_phone = client.patch(
        "/auth/me",
        headers=headers,
        json={
            "name": "Driver",
            "email": "whatsapp-profile@example.com",
            "whatsapp_phone": "9876543210",
            "whatsapp_consent": True,
        },
    )
    assert bad_phone.status_code == 422

    updated = client.patch(
        "/auth/me",
        headers=headers,
        json={
            "name": "Driver",
            "email": "whatsapp-profile@example.com",
            "whatsapp_phone": "+91 98765 43210",
            "whatsapp_consent": True,
        },
    )
    assert updated.status_code == 200
    assert updated.json()["whatsapp_phone"] == "+919876543210"
    assert updated.json()["whatsapp_consent"] is True


def test_cancel_booking_sends_whatsapp_and_revokes_pass(client, monkeypatch):
    headers = login(client, "whatsapp-cancel@example.com")
    monkeypatch.setenv("WHATSAPP_ACCESS_TOKEN", "test-access-token")
    monkeypatch.setenv("WHATSAPP_PHONE_NUMBER_ID", "123456789")
    monkeypatch.setenv("WHATSAPP_GRAPH_API_VERSION", "v23.0")
    monkeypatch.setattr(FakeMetaClient, "response_status", 200)
    monkeypatch.setattr(FakeMetaClient, "requests", [])
    monkeypatch.setattr(whatsapp.httpx, "AsyncClient", FakeMetaClient)

    now = datetime.now(timezone.utc)
    booking_resp = client.post(
        "/bookings",
        headers=headers,
        json={
            "slot_id": 1,
            "start_time": (now + timedelta(hours=1)).isoformat(),
            "end_time": (now + timedelta(hours=2)).isoformat(),
            "whatsapp_phone": "+919876543210",
            "whatsapp_consent": True,
        },
    )
    assert booking_resp.status_code == 201
    booking_id = booking_resp.json()["id"]

    with SessionLocal() as db:
        db.add(models.ParkingPassToken(
            booking_id=booking_id,
            token_hash="cancel-test-token-hash",
            expires_at=now + timedelta(days=1),
        ))
        db.commit()

    cancel_resp = client.delete(f"/bookings/{booking_id}", headers=headers)
    assert cancel_resp.status_code == 200
    assert cancel_resp.json()["status"] == "cancelled"
    assert len(FakeMetaClient.requests) == 1
    assert FakeMetaClient.requests[0]["payload"]["template"]["name"] == "parksense_booking_cancelled"

    with SessionLocal() as db:
        token = db.query(models.ParkingPassToken).filter_by(booking_id=booking_id).one()
        notif = db.query(models.WhatsAppNotification).filter_by(
            booking_id=booking_id, event_type="booking_cancelled"
        ).one()
        assert token.revoked_at is not None
        assert notif.status == "sent"


@pytest.mark.anyio
async def test_send_expiry_reminders_notifies_expiring_bookings(client, monkeypatch):
    login(client, "whatsapp-expiry@example.com")
    monkeypatch.setenv("WHATSAPP_ACCESS_TOKEN", "test-access-token")
    monkeypatch.setenv("WHATSAPP_PHONE_NUMBER_ID", "123456789")
    monkeypatch.setenv("WHATSAPP_GRAPH_API_VERSION", "v23.0")
    monkeypatch.setattr(FakeMetaClient, "response_status", 200)
    monkeypatch.setattr(FakeMetaClient, "requests", [])
    monkeypatch.setattr(whatsapp.httpx, "AsyncClient", FakeMetaClient)

    now = datetime.now(timezone.utc)
    with SessionLocal() as db:
        user = db.query(models.User).filter_by(email="whatsapp-expiry@example.com").one()
        user.whatsapp_phone = "+919876543210"
        user.whatsapp_consent = True
        booking = models.Booking(
            user_id=user.id,
            slot_id=1,
            start_time=now - timedelta(minutes=50),
            end_time=now + timedelta(minutes=10),
            status="active",
            payment_status="paid",
            price=20.0,
        )
        db.add(booking)
        db.commit()
        booking_id = booking.id

        await whatsapp.send_expiry_reminders(db)
        notif = db.query(models.WhatsAppNotification).filter_by(
            booking_id=booking_id, event_type="booking_expiring"
        ).one()
        assert notif.status == "sent"
        assert FakeMetaClient.requests[0]["payload"]["template"]["name"] == "parksense_booking_expiring"
