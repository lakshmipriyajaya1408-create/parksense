from collections import defaultdict
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.orm import Session
from ..database import get_db
from .. import models, schemas, auth, ml, rules

router = APIRouter(prefix="/admin", tags=["admin"])


def _lot_slots(db: Session, lot_id: int) -> list[models.Slot]:
    if not db.get(models.ParkingLot, lot_id):
        raise HTTPException(404, "Lot not found")
    slots = db.query(models.Slot).filter_by(lot_id=lot_id).order_by(models.Slot.id).all()
    if not slots:
        raise HTTPException(400, "This lot has no slots")
    return slots


@router.post("/simulate-history")
def simulate_history(body: schemas.SimulateIn, db: Session = Depends(get_db),
                     _admin=Depends(auth.admin_only)):
    """Fill occupancy_logs with realistic synthetic hourly history (flagged simulated=True)."""
    slots = _lot_slots(db, body.lot_id)
    now = datetime.now(timezone.utc)
    if body.replace:
        db.query(models.OccupancyLog).filter(
            models.OccupancyLog.simulated == True,  # noqa: E712
            models.OccupancyLog.slot_id.in_(select(models.Slot.id).where(models.Slot.lot_id == body.lot_id)),
        ).delete(synchronize_session=False)
    rows = ml.pm().simulate([s.id for s in slots], now, body.days, body.seed)
    db.bulk_insert_mappings(models.OccupancyLog, [
        {"slot_id": sid, "timestamp": ts.replace(tzinfo=timezone.utc), "is_occupied": occ, "simulated": True}
        for sid, ts, occ in rows])
    db.commit()
    return {"lot_id": body.lot_id, "rows_inserted": len(rows), "days": body.days,
            "from": rows[0][1].isoformat() + "Z", "to": rows[-1][1].isoformat() + "Z"}


@router.post("/train-prediction")
def train_prediction(body: schemas.TrainIn, db: Session = Depends(get_db),
                     _admin=Depends(auth.admin_only)):
    """Train the availability model for a lot from its occupancy_logs and save it."""
    _lot_slots(db, body.lot_id)
    q = (db.query(models.OccupancyLog.slot_id, models.OccupancyLog.timestamp,
                  models.OccupancyLog.is_occupied, models.OccupancyLog.simulated)
         .join(models.Slot, models.OccupancyLog.slot_id == models.Slot.id)
         .filter(models.Slot.lot_id == body.lot_id).order_by(models.OccupancyLog.timestamp))
    logs = q.all()
    if len({(t.replace(minute=0, second=0, microsecond=0)) for _, t, _, _ in logs}) < 72:
        raise HTTPException(400, "Need at least 3 days of hourly history. "
                                 "Run POST /admin/simulate-history first.")
    try:
        bundle = ml.pm().train([r[0] for r in logs], [r[1] for r in logs], [bool(r[2]) for r in logs])
    except RuntimeError as e:
        raise HTTPException(503, str(e))
    bundle["rows_simulated"] = sum(1 for r in logs if r[3])
    bundle["rows_real"] = len(logs) - bundle["rows_simulated"]
    ml.save_bundle(body.lot_id, bundle)
    return {"lot_id": body.lot_id, "algorithm": bundle["kind"], "history_hours": bundle["hours"],
            "train_rows": bundle["train_rows"], "test_rows": bundle["test_rows"],
            "rows_simulated": bundle["rows_simulated"], "rows_real": bundle["rows_real"],
            "metrics": bundle["metrics"], "skipped_algorithms": bundle["skipped"]}


@router.get("/analytics")
def analytics(lot_id: int, db: Session = Depends(get_db), _admin=Depends(auth.admin_only)):
    slots = _lot_slots(db, lot_id)
    ids = [s.id for s in slots]
    now = datetime.now(timezone.utc)
    offset = ml.local_offset()

    state = defaultdict(int)
    for s in slots:
        state[s.detected_state] += 1

    bookings = db.query(models.Booking).filter(models.Booking.slot_id.in_(ids)).all()
    by_status: dict = defaultdict(int)
    per_day: dict = defaultdict(lambda: [0, 0.0])
    for b in bookings:
        by_status[b.status] += 1
        if b.status != "cancelled":
            day = (rules.utc(b.start_time) + offset).date().isoformat()
            per_day[day][0] += 1
            per_day[day][1] += b.price
    active_now = sum(1 for b in bookings if b.status == "active"
                     and rules.utc(b.start_time) <= now < rules.utc(b.end_time))

    logs = (db.query(models.OccupancyLog.timestamp, models.OccupancyLog.is_occupied)
            .join(models.Slot, models.OccupancyLog.slot_id == models.Slot.id)
            .filter(models.Slot.lot_id == lot_id).all())
    hour_sum, hour_n = [0.0] * 24, [0] * 24
    for ts, occ in logs:
        h = (rules.utc(ts) + offset).hour
        hour_sum[h] += bool(occ)
        hour_n[h] += 1

    return {
        "lot_id": lot_id,
        "slots": {"total": len(slots), "occupied": state["occupied"], "vacant": state["vacant"],
                  "unknown": state["unknown"]},
        "bookings": {"total": len(bookings), "active_now": active_now, "by_status": dict(by_status),
                     "reassigned": sum(1 for b in bookings if b.reassigned_from is not None)},
        "revenue": {"booked": round(sum(b.price for b in bookings if b.status != "cancelled"), 2),
                    "completed": round(sum(b.price for b in bookings if b.status in ("completed", "overstay")), 2)},
        "bookings_per_day": [{"date": d, "bookings": v[0], "revenue": round(v[1], 2)}
                             for d, v in sorted(per_day.items())[-14:]],
        "hourly_occupancy": [round(hour_sum[h] / hour_n[h], 3) if hour_n[h] else None for h in range(24)],
        "hourly_occupancy_note": "Average share of slots occupied by local hour (0-23), from occupancy_logs.",
    }


@router.get("/bookings")
def all_bookings(lot_id: int = None, db: Session = Depends(get_db), _admin=Depends(auth.admin_only)):
    """All bookings across all lots (or filtered by lot_id), with user and slot info."""
    q = (db.query(models.Booking, models.User.name, models.User.email,
                  models.Slot.slot_number, models.ParkingLot.name.label("lot_name"))
         .join(models.User, models.Booking.user_id == models.User.id)
         .join(models.Slot, models.Booking.slot_id == models.Slot.id)
         .join(models.ParkingLot, models.Slot.lot_id == models.ParkingLot.id))
    if lot_id:
        q = q.filter(models.Slot.lot_id == lot_id)
    q = q.order_by(models.Booking.id.desc())
    rows = q.all()
    return [
        {
            "booking_id": b.id,
            "user_name": name,
            "user_email": email,
            "slot_number": slot_number,
            "lot_name": lot_name,
            "slot_id": b.slot_id,
            "start_time": rules.utc(b.start_time).isoformat(),
            "end_time": rules.utc(b.end_time).isoformat(),
            "status": b.status,
            "price": b.price,
            "arrived_at": rules.utc(b.arrived_at).isoformat() if b.arrived_at else None,
            "reassigned_from": b.reassigned_from,
        }
        for b, name, email, slot_number, lot_name in rows
    ]


@router.get("/whatsapp-notifications")
def whatsapp_notifications(
    lot_id: int | None = None,
    limit: int = Query(default=50, ge=1, le=200),
    db: Session = Depends(get_db),
    _admin=Depends(auth.admin_only),
):
    q = (
        db.query(models.WhatsAppNotification, models.Booking, models.User.name)
        .join(models.Booking, models.WhatsAppNotification.booking_id == models.Booking.id)
        .join(models.User, models.WhatsAppNotification.user_id == models.User.id)
        .join(models.Slot, models.Booking.slot_id == models.Slot.id)
    )
    if lot_id is not None:
        q = q.filter(models.Slot.lot_id == lot_id)
    rows = q.order_by(models.WhatsAppNotification.created_at.desc()).limit(limit).all()
    return [
        {
            "id": notification.id,
            "booking_id": booking.id,
            "customer": name,
            "recipient_phone": f"***{notification.recipient_phone[-4:]}",
            "event_type": notification.event_type,
            "template_name": notification.template_name,
            "status": notification.status,
            "error_message": notification.error_message,
            "created_at": rules.utc(notification.created_at).isoformat(),
            "updated_at": rules.utc(notification.updated_at).isoformat(),
        }
        for notification, booking, name in rows
    ]


@router.get("/alerts")
def alerts(lot_id: int, db: Session = Depends(get_db), _admin=Depends(auth.admin_only)):
    """Current overstays, auto-reassigned bookings and possible no-shows for one lot."""
    num = {s.id: s.slot_number for s in _lot_slots(db, lot_id)}
    now = datetime.now(timezone.utc)
    rows = (db.query(models.Booking, models.User.name)
            .join(models.User, models.Booking.user_id == models.User.id)
            .filter(models.Booking.slot_id.in_(list(num))).all())
    out = {"overstays": [], "reassigned": [], "possible_no_shows": []}
    for b, user in rows:
        start, end = rules.utc(b.start_time), rules.utc(b.end_time)
        base = {"booking_id": b.id, "user": user, "slot_number": num[b.slot_id],
                "start_time": start.isoformat(), "end_time": end.isoformat()}
        if b.status == "overstay":
            out["overstays"].append({**base, "minutes_over": int((now - end).total_seconds() // 60)})
        if b.status == "active" and b.reassigned_from is not None:
            out["reassigned"].append({**base, "from_slot": num.get(b.reassigned_from)})
        if b.status == "active" and b.arrived_at is None and start + rules.GRACE <= now < end:
            out["possible_no_shows"].append(base)
    return out