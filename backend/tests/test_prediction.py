import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

import numpy as np
import pytest

from app import models
from app.database import SessionLocal
from .conftest import login

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "ai"))
import predict_model  # noqa: E402

# Wednesday 16 Dec 2026 in IST: 11:00 = 05:30Z (peak), 03:00 = 15 Dec 21:30Z (night)
PEAK = "2026-12-16T05:30:00Z"
NIGHT = "2026-12-15T21:30:00Z"


def admin(client):
    return login(client, "admin@t.com", register=False)


def trained(client, days=21):
    h = admin(client)
    r = client.post("/admin/simulate-history", json={"lot_id": 1, "days": days}, headers=h)
    assert r.status_code == 200
    r = client.post("/admin/train-prediction", json={"lot_id": 1}, headers=h)
    assert r.status_code == 200, r.text
    return h, r.json()


def test_simulate_replaces_instead_of_doubling(client):
    h = admin(client)
    r = client.post("/admin/simulate-history", json={"lot_id": 1, "days": 7}, headers=h)
    assert r.json()["rows_inserted"] == 2 * 24 * 7
    client.post("/admin/simulate-history", json={"lot_id": 1, "days": 7}, headers=h)
    r = client.post("/admin/train-prediction", json={"lot_id": 1}, headers=h)
    assert r.json()["rows_simulated"] == 2 * 24 * 7


def test_train_needs_history_and_admin(client):
    assert client.post("/admin/train-prediction", json={"lot_id": 1}, headers=admin(client)).status_code == 400
    u = login(client, "u@t.com")
    for path, body in [("/admin/simulate-history", {"lot_id": 1}), ("/admin/train-prediction", {"lot_id": 1})]:
        assert client.post(path, json=body, headers=u).status_code == 403
    assert client.get("/admin/analytics?lot_id=1", headers=u).status_code == 403


def test_model_learns_the_daily_pattern(client):
    _, info = trained(client)
    assert info["algorithm"] == "xgboost"
    m = info["metrics"]
    assert m["near_term"]["roc_auc"] > 0.7
    assert set(m) == {"near_term", "far_horizon", "baseline_hour_of_week"}
    peak = client.get(f"/predict/availability?lot_id=1&at={PEAK}").json()
    night = client.get(f"/predict/availability?lot_id=1&at={NIGHT}").json()
    assert peak["occupancy_rate"] > night["occupancy_rate"] + 0.3
    assert peak["expected_free_slots"] < night["expected_free_slots"]


def test_availability_before_training_and_slot_level(client):
    assert client.get("/predict/availability?lot_id=1").status_code == 409
    assert client.get("/predict/availability?lot_id=99").status_code == 404
    trained(client)
    r = client.get(f"/predict/availability?lot_id=1&slot_id=2&at={PEAK}").json()
    assert r["slot_number"] == "A2" and 0 <= r["free_probability"] <= 1
    assert client.get("/predict/availability?lot_id=1&slot_id=999").status_code == 404


def test_trip_planner_selects_available_iot_lot(client):
    db = SessionLocal()
    lot = db.query(models.ParkingLot).first()
    lot.name = "Marina Parking Zone A"
    lot.location = "Marina Beach"
    lot.camera_source = "camera-1"
    lot_id = lot.id
    db.commit()
    db.close()

    response = client.post("/predict/trip-planner", json={"destination": "Marina Beach"})
    assert response.status_code == 200
    result = response.json()

    assert result["is_destination_parking_full"] is False
    assert result["recommended_lot_id"] == lot_id
    recommended = next(item for item in result["recommendations"] if item["lot_id"] == lot_id)
    assert recommended["predicted_free_slots"] > 0
    assert recommended["verification_status"] == "verified_camera"


def test_trip_planner_recommends_walkable_alternative_when_destination_is_full(client):
    db = SessionLocal()
    destination_lot = db.query(models.ParkingLot).first()
    destination_lot.name = "Marina Parking Zone A"
    destination_lot.location = "Marina Beach"
    for slot in destination_lot.slots:
        slot.detected_state = "occupied"

    alternative = models.ParkingLot(
        name="Gateway Parking", location="Kutchery Road, Mylapore", total_slots=1,
        camera_source="camera-2", base_price=30.0,
    )
    db.add(alternative)
    db.flush()
    db.add(models.Slot(
        lot_id=alternative.id, slot_number="B1", polygon_coords=[0, 0, 10, 10],
        detected_state="vacant",
    ))
    db.commit()
    alternative_id = alternative.id
    db.close()

    response = client.post("/predict/trip-planner", json={"destination": "Marina Beach"})
    assert response.status_code == 200
    result = response.json()

    assert result["is_destination_parking_full"] is True
    assert result["recommended_lot_id"] == alternative_id
    recommended = next(item for item in result["recommendations"] if item["lot_id"] == alternative_id)
    assert recommended["predicted_free_slots"] > 0
    assert recommended["walking_distance_meters"] > 0
    assert result["recommended_walk_distance_meters"] == recommended["walking_distance_meters"]


def test_trip_planner_honors_cheapest_preference(client):
    db = SessionLocal()
    nearest = db.query(models.ParkingLot).first()
    nearest.name = "Nearest Parking"
    nearest.location = "Marina Beach"
    nearest.base_price = 50.0

    cheaper = models.ParkingLot(
        name="Budget Parking", location="Marina Beach", total_slots=1,
        camera_source="camera-budget", base_price=10.0,
    )
    db.add(cheaper)
    db.flush()
    db.add(models.Slot(
        lot_id=cheaper.id, slot_number="B1", polygon_coords=[0, 0, 10, 10],
        detected_state="vacant",
    ))
    db.commit()
    cheaper_id = cheaper.id
    db.close()

    response = client.post(
        "/predict/trip-planner",
        json={"destination": "Marina Beach", "preference": "Cheapest"},
    )
    assert response.status_code == 200
    assert response.json()["recommended_lot_id"] == cheaper_id


def test_trip_planner_honors_most_available_preference(client):
    db = SessionLocal()
    nearest = db.query(models.ParkingLot).first()
    nearest.name = "Nearest Parking"
    nearest.location = "Marina Beach"

    higher_capacity = models.ParkingLot(
        name="High Capacity Parking", location="Marina Beach", total_slots=3,
        camera_source="camera-capacity", base_price=30.0,
    )
    db.add(higher_capacity)
    db.flush()
    for index in range(3):
        db.add(models.Slot(
            lot_id=higher_capacity.id, slot_number=f"C{index + 1}",
            polygon_coords=[0, 0, 10, 10], detected_state="vacant",
        ))
    db.commit()
    higher_capacity_id = higher_capacity.id
    db.close()

    response = client.post(
        "/predict/trip-planner",
        json={"destination": "Marina Beach", "preference": "Most Available"},
    )
    assert response.status_code == 200
    assert response.json()["recommended_lot_id"] == higher_capacity_id


def test_trip_planner_handles_no_available_lots(client):
    db = SessionLocal()
    lot = db.query(models.ParkingLot).first()
    lot.name = "Marina Parking Zone A"
    lot.location = "Marina Beach"
    for slot in lot.slots:
        slot.detected_state = "occupied"
    db.commit()
    db.close()

    response = client.post("/predict/trip-planner", json={"destination": "Marina Beach"})
    assert response.status_code == 200
    result = response.json()

    assert result["recommended_lot_id"] is None
    assert "No parking slots" in result["ai_reasoning"]


def test_trip_planner_excludes_slots_booked_during_the_visit(client):
    db = SessionLocal()
    lot = db.query(models.ParkingLot).first()
    lot.name = "Marina Parking Zone A"
    lot.location = "Marina Beach"
    user_id = db.query(models.User).first().id
    start = datetime.now(timezone.utc) + timedelta(minutes=5)
    end = start + timedelta(hours=3)
    slot_ids = [slot.id for slot in lot.slots]
    for slot_id in slot_ids:
        db.add(models.Booking(
            user_id=user_id, slot_id=slot_id, start_time=start, end_time=end,
            status="active", price=20.0,
        ))
    db.commit()
    lot_id = lot.id
    db.close()

    response = client.post("/predict/trip-planner", json={"destination": "Marina Beach"})
    assert response.status_code == 200
    result = response.json()
    recommended = next(item for item in result["recommendations"] if item["lot_id"] == lot_id)

    assert recommended["predicted_free_slots"] == 0
    assert recommended["recommended_slot_id"] is None
    assert result["recommended_lot_id"] is None


def test_trip_planner_returns_both_full_landmarks_and_nearby_walk_distance(client):
    db = SessionLocal()
    central = db.query(models.ParkingLot).first()
    central.name = "Chennai Central IoT Hub"
    central.location = "Chennai Central Station"

    def add_lot(lot_id, name, location, state):
        lot = models.ParkingLot(
            id=lot_id, name=name, location=location, total_slots=1,
            camera_source=f"camera-{lot_id}", base_price=30.0,
        )
        db.add(lot)
        db.flush()
        db.add(models.Slot(
            lot_id=lot.id, slot_number=f"S{lot_id}", polygon_coords=[0, 0, 10, 10],
            detected_state=state,
        ))

    add_lot(8, "SmartPark Zone", "North Mada Street, Mylapore Temple", "occupied")
    add_lot(10, "Transit Parking", "Beach Promenade, Marina Beach", "occupied")
    add_lot(11, "Gateway Parking", "Luz Church Road, Mylapore", "vacant")
    db.commit()
    db.close()

    response = client.post("/predict/trip-planner", json={"destination": "Marina Beach"})
    assert response.status_code == 200
    result = response.json()
    lots_by_id = {lot["lot_id"]: lot for lot in result["recommendations"]}

    assert result["recommended_lot_id"] == 11
    assert lots_by_id[10]["predicted_free_slots"] == 0
    assert lots_by_id[8]["predicted_free_slots"] == 0
    assert result["recommended_walk_distance_meters"] == lots_by_id[11]["walking_distance_meters"]
    assert result["recommended_walk_distance_meters"] > 0


def test_dynamic_pricing(client):
    q = lambda a, b: client.get(f"/predict/quote?slot_id=1&start={a}&end={b}")
    assert q("2026-12-16T05:30:00Z", "2026-12-16T07:30:00Z").json()["price"] == 40.0   # flat, no model
    trained(client)
    peak = q("2026-12-16T05:30:00Z", "2026-12-16T07:30:00Z").json()
    night = q("2026-12-15T21:30:00Z", "2026-12-15T23:30:00Z").json()
    assert peak["price"] > 40.0 > night["price"]
    assert len(peak["hours"]) == 2 and peak["hours"][0]["multiplier"] >= 1.25


def test_booking_uses_dynamic_price_and_24h_cap(client):
    trained(client)
    h = login(client, "a@t.com")
    now = datetime.now(timezone.utc)
    body = {"slot_id": 1, "start_time": now.isoformat(), "end_time": (now + timedelta(hours=2)).isoformat()}
    r = client.post("/bookings", json=body, headers=h)
    assert r.status_code == 201 and r.json()["price"] > 0
    body["end_time"] = (now + timedelta(hours=30)).isoformat()
    body["slot_id"] = 2
    assert client.post("/bookings", json=body, headers=h).status_code == 400


def test_analytics(client):
    h = login(client, "a@t.com")
    now = datetime.now(timezone.utc)
    for sid in (1, 2):
        client.post("/bookings", json={"slot_id": sid, "start_time": (now - timedelta(minutes=5)).isoformat(),
                                       "end_time": (now + timedelta(hours=2)).isoformat()}, headers=h)
    bid = client.get("/bookings/me", headers=h).json()[0]["id"]
    client.delete(f"/bookings/{bid}", headers=h)
    admin(client)
    client.post("/admin/simulate-history", json={"lot_id": 1, "days": 3}, headers=admin(client))
    a = client.get("/admin/analytics?lot_id=1", headers=admin(client)).json()
    assert a["slots"]["total"] == 2 and a["slots"]["vacant"] == 2
    assert a["bookings"]["total"] == 2 and a["bookings"]["by_status"] == {"active": 1, "cancelled": 1}
    assert a["bookings"]["active_now"] == 1 and a["revenue"]["booked"] > 0
    assert len(a["hourly_occupancy"]) == 24 and all(v is not None for v in a["hourly_occupancy"])


def test_baseline_fallback_when_compiled_packages_unavailable(monkeypatch):
    monkeypatch.setattr(predict_model, "CANDIDATES", [("xgboost", lambda: 1 / 0),
                                                     ("profile-baseline", predict_model.ProfileBaseline)])
    rows = predict_model.simulate([1, 2, 3], datetime(2026, 11, 14, 12), days=14)
    bundle = predict_model.train([r[0] for r in rows], [r[1] for r in rows], [r[2] for r in rows])
    assert bundle["kind"] == "profile-baseline" and "xgboost" in bundle["skipped"][0]
    p_peak = predict_model.predict_occupancy(bundle, [1, 2, 3], datetime(2026, 12, 16, 5, 30)).mean()
    p_night = predict_model.predict_occupancy(bundle, [1, 2, 3], datetime(2026, 12, 15, 21, 30)).mean()
    assert p_peak > p_night + 0.3


def test_metrics_helpers():
    y = np.array([0, 0, 1, 1])
    assert predict_model.scores(y, np.array([0.1, 0.2, 0.8, 0.9]))["roc_auc"] == 1.0
    assert predict_model.scores(y, np.array([0.5, 0.5, 0.5, 0.5]))["roc_auc"] == 0.5
