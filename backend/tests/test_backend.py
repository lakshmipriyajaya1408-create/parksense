from datetime import datetime, timedelta, timezone
from .conftest import login
from app.routers import detection


def window(start_h, end_h):
    now = datetime.now(timezone.utc)
    return {"start_time": (now + timedelta(hours=start_h)).isoformat(),
            "end_time": (now + timedelta(hours=end_h)).isoformat()}


def test_booking_price_and_overlap(client):
    h = login(client, "a@t.com")
    r = client.post("/bookings", json={"slot_id": 1, **window(1, 3)}, headers=h)
    assert r.status_code == 201 and r.json()["price"] == 40.0
    # overlapping window on same slot -> 409
    assert client.post("/bookings", json={"slot_id": 1, **window(2, 4)}, headers=h).status_code == 409
    # back-to-back is allowed
    assert client.post("/bookings", json={"slot_id": 1, **window(3, 4)}, headers=h).status_code == 201
    # different slot is allowed
    assert client.post("/bookings", json={"slot_id": 2, **window(1, 3)}, headers=h).status_code == 201


def test_invalid_windows(client):
    h = login(client, "a@t.com")
    assert client.post("/bookings", json={"slot_id": 1, **window(3, 1)}, headers=h).status_code == 400
    assert client.post("/bookings", json={"slot_id": 1, **window(-3, -1)}, headers=h).status_code == 400
    assert client.post("/bookings", json={"slot_id": 99, **window(1, 2)}, headers=h).status_code == 404
    assert client.post("/bookings", json={"slot_id": 1, **window(1, 2)}).status_code == 401


def test_cancel_frees_slot_and_ownership(client):
    a, b = login(client, "a@t.com"), login(client, "b@t.com")
    bid = client.post("/bookings", json={"slot_id": 1, **window(1, 3)}, headers=a).json()["id"]
    assert client.delete(f"/bookings/{bid}", headers=b).status_code == 404   # not yours
    assert client.delete(f"/bookings/{bid}", headers=a).json()["status"] == "cancelled"
    assert client.post("/bookings", json={"slot_id": 1, **window(1, 3)}, headers=b).status_code == 201
    assert len(client.get("/bookings/me", headers=a).json()) == 1


def test_reserved_status_now(client):
    h = login(client, "a@t.com")
    client.post("/bookings", json={"slot_id": 1, **window(-1, 2)}, headers=h)
    st = {s["slot_number"]: s["status"] for s in client.get("/lots/1/slots").json()}
    assert st == {"A1": "reserved", "A2": "free"}


def test_detect_updates_slots_and_logs(client, monkeypatch):
    monkeypatch.setattr(detection, "_run_detector", lambda img, slots: {1: "occupied", 2: "vacant"})
    admin = login(client, "admin@t.com", register=False)
    r = client.post("/detect", data={"lot_id": 1}, files={"file": ("f.jpg", b"x", "image/jpeg")}, headers=admin)
    assert r.status_code == 200
    st = {s["slot_number"]: s["status"] for s in client.get("/lots/1/slots").json()}
    assert st == {"A1": "occupied", "A2": "free"}
    # normal users cannot call /detect
    u = login(client, "u@t.com")
    assert client.post("/detect", data={"lot_id": 1}, files={"file": ("f.jpg", b"x", "image/jpeg")}, headers=u).status_code == 403


def test_unknown_detection_clears_stale_slot_state(client):
    from app.database import SessionLocal
    from app import models

    with SessionLocal() as db:
        slot = db.get(models.Slot, 1)
        slot.detected_state = "occupied"
        db.commit()
        logs_before = db.query(models.OccupancyLog).filter_by(slot_id=slot.id).count()

        result = detection.apply_detection(db, [slot], {})

        assert result == [{"slot_id": slot.id, "state": "unknown"}]
        assert db.get(models.Slot, slot.id).detected_state == "unknown"
        assert db.query(models.OccupancyLog).filter_by(slot_id=slot.id).count() == logs_before
