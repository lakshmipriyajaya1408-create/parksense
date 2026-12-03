from datetime import datetime, timedelta, timezone

from .conftest import SessionLocal
from app import ml, models


def test_public_insights_aggregates_recent_history_without_personal_data(client):
    db = SessionLocal()
    now = datetime.now(timezone.utc)
    slots = db.query(models.Slot).order_by(models.Slot.id).all()
    slots[0].detected_state = "occupied"
    db.add(models.OccupancyLog(
        slot_id=slots[0].id,
        timestamp=now - timedelta(hours=1),
        is_occupied=True,
        simulated=False,
    ))
    db.add(models.OccupancyLog(
        slot_id=slots[1].id,
        timestamp=now - timedelta(hours=1),
        is_occupied=False,
        simulated=True,
    ))
    db.commit()
    db.close()

    response = client.get("/lots/insights?days=14")

    assert response.status_code == 200
    data = response.json()
    assert data["history"] == {"real_samples": 1, "simulated_samples": 1}
    assert data["locations"][0]["occupied"] == 1
    assert data["locations"][0]["available"] == 1
    local_hour = (now - timedelta(hours=1) + ml.local_offset()).hour
    hourly = data["hourly_occupancy"][local_hour]
    assert hourly == {
        "hour": local_hour,
        "occupancy_percent": 50,
        "sample_count": 2,
        "real_sample_count": 1,
        "simulated_sample_count": 1,
    }
    assert "bookings" not in data and "users" not in data


def test_public_insights_validates_time_window_and_lot(client):
    assert client.get("/lots/insights?days=0").status_code == 422
    assert client.get("/lots/insights?lot_id=999").status_code == 404
