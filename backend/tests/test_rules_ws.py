from datetime import datetime, timedelta, timezone
from .conftest import login
from app.database import SessionLocal
from app import models
from app.routers import detection


def window(start_h, end_h):
    now = datetime.now(timezone.utc)
    return {"start_time": (now + timedelta(hours=start_h)).isoformat(),
            "end_time": (now + timedelta(hours=end_h)).isoformat()}


def detect(client, monkeypatch, states):
    monkeypatch.setattr(detection, "_run_detector", lambda img, slots: states)
    admin = login(client, "admin@t.com", register=False)
    r = client.post("/detect", data={"lot_id": 1}, files={"file": ("f.jpg", b"x", "image/jpeg")}, headers=admin)
    assert r.status_code == 200
    return r


def test_auto_reassign_once_and_notify(client, monkeypatch):
    a = login(client, "a@t.com")
    client.post("/bookings", json={"slot_id": 1, **window(-1, 2)}, headers=a)  # started 1h ago, not arrived
    detect(client, monkeypatch, {1: "occupied", 2: "vacant"})
    b = client.get("/bookings/me", headers=a).json()[0]
    assert b["slot_id"] == 2 and b["reassigned_from"] == 1 and b["status"] == "active"
    notes = client.get("/notifications/me", headers=a).json()
    assert len(notes) == 1 and "moved to slot A2" in notes[0]["message"]
    # a second detection must not move it again
    detect(client, monkeypatch, {1: "occupied", 2: "occupied"})
    assert client.get("/bookings/me", headers=a).json()[0]["slot_id"] == 2
    assert len(client.get("/notifications/me", headers=a).json()) == 1


def test_arrived_driver_is_not_moved(client, monkeypatch):
    a = login(client, "a@t.com")
    bid = client.post("/bookings", json={"slot_id": 1, **window(-1, 2)}, headers=a).json()["id"]
    r = client.post(f"/bookings/{bid}/arrive", headers=a)
    assert r.status_code == 200 and r.json()["arrived_at"] is not None
    detect(client, monkeypatch, {1: "occupied", 2: "vacant"})
    assert client.get("/bookings/me", headers=a).json()[0]["slot_id"] == 1


def test_arrive_rules(client):
    a, b = login(client, "a@t.com"), login(client, "b@t.com")
    far = client.post("/bookings", json={"slot_id": 1, **window(5, 6)}, headers=a).json()["id"]
    assert client.post(f"/bookings/{far}/arrive", headers=a).status_code == 400   # too early
    assert client.post(f"/bookings/{far}/arrive", headers=b).status_code == 404   # not yours


def test_blocked_when_no_free_slot_notifies_once(client, monkeypatch):
    a = login(client, "a@t.com")
    client.post("/bookings", json={"slot_id": 1, **window(-1, 2)}, headers=a)
    for _ in range(2):
        detect(client, monkeypatch, {1: "occupied", 2: "occupied"})
    assert client.get("/bookings/me", headers=a).json()[0]["slot_id"] == 1
    notes = client.get("/notifications/me", headers=a).json()
    assert len(notes) == 1 and "no free slot" in notes[0]["message"]


def test_overstay_and_completed(client, monkeypatch):
    a = login(client, "a@t.com")
    db = SessionLocal()
    now = datetime.now(timezone.utc)
    uid = db.query(models.User).filter_by(email="a@t.com").one().id
    for slot_id in (1, 2):
        db.add(models.Booking(user_id=uid, slot_id=slot_id, start_time=now - timedelta(hours=3),
                              end_time=now - timedelta(minutes=1), price=0))
    db.commit(); db.close()
    detect(client, monkeypatch, {1: "occupied", 2: "vacant"})
    status = {b["slot_id"]: b["status"] for b in client.get("/bookings/me", headers=a).json()}
    assert status == {1: "overstay", 2: "completed"}
    notes = client.get("/notifications/me", headers=a).json()
    assert len(notes) == 1 and "vacate" in notes[0]["message"]


def test_websocket_snapshot_and_live_update(client, monkeypatch):
    with client.websocket_connect("/ws/slots?lot_id=1") as sock:
        first = sock.receive_json()
        assert first["type"] == "slots" and len(first["slots"]) == 2
        detect(client, monkeypatch, {1: "occupied", 2: "vacant"})
        msg = sock.receive_json()
        assert {s["slot_number"]: s["status"] for s in msg["slots"]} == {"A1": "occupied", "A2": "free"}
        a = login(client, "a@t.com")
        client.post("/bookings", json={"slot_id": 2, **window(-1, 2)}, headers=a)
        msg = sock.receive_json()
        assert {s["slot_number"]: s["status"] for s in msg["slots"]}["A2"] == "reserved"


def test_ensure_columns_migrates_old_database():
    from sqlalchemy import create_engine, text, inspect
    import app.database as dbmod
    eng = create_engine("sqlite:///./old.db")
    with eng.begin() as c:
        c.execute(text("DROP TABLE IF EXISTS bookings"))
        c.execute(text("CREATE TABLE bookings (id INTEGER PRIMARY KEY, user_id INT, slot_id INT, "
                       "start_time DATETIME, end_time DATETIME, status VARCHAR(20), price FLOAT)"))
    real = dbmod.engine
    try:
        dbmod.engine = eng
        dbmod.ensure_columns()
        cols = {c["name"] for c in inspect(eng).get_columns("bookings")}
    finally:
        dbmod.engine = real
        eng.dispose()
    import os; os.remove("old.db")
    assert {"arrived_at", "reassigned_from"} <= cols
