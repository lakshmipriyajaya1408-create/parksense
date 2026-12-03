"""Booking rules that run after each camera update: auto-reassign, overstay and completion."""
import math
from datetime import datetime, timedelta, timezone
from sqlalchemy.orm import Session
from . import models

GRACE = timedelta(minutes=10)  # how long a booker has to arrive before an occupied slot is treated as taken


def utc(dt: datetime) -> datetime:
    return dt.replace(tzinfo=timezone.utc) if dt.tzinfo is None else dt.astimezone(timezone.utc)


def _center(box):
    return (box[0] + box[2]) / 2, (box[1] + box[3]) / 2


def _notify(db: Session, user_id: int, message: str, dedupe: bool = False) -> None:
    if dedupe and db.query(models.Notification).filter_by(user_id=user_id, message=message).first():
        return
    db.add(models.Notification(user_id=user_id, message=message))


def nearest_free_slot(db: Session, booking: models.Booking, slot: models.Slot):
    """Closest slot in the same lot that is seen vacant and has no booking overlapping this one."""
    start, end = utc(booking.start_time), utc(booking.end_time)
    busy = {b.slot_id for b in db.query(models.Booking).filter(
        models.Booking.status == "active", models.Booking.id != booking.id,
        models.Booking.start_time < end, models.Booking.end_time > start)}
    cx, cy = _center(slot.polygon_coords)
    candidates = [s for s in db.query(models.Slot).filter_by(lot_id=slot.lot_id)
                  if s.id != slot.id and s.detected_state == "vacant" and s.id not in busy]
    return min(candidates, key=lambda s: math.hypot(_center(s.polygon_coords)[0] - cx,
                                                    _center(s.polygon_coords)[1] - cy), default=None)


def process_lot(db: Session, lot_id: int, now: datetime | None = None) -> list[str]:
    now = now or datetime.now(timezone.utc)
    events: list[str] = []
    bookings = (db.query(models.Booking)
                .join(models.Slot, models.Booking.slot_id == models.Slot.id)
                .filter(models.Slot.lot_id == lot_id, models.Booking.status == "active").all())
    for b in bookings:
        slot = db.get(models.Slot, b.slot_id)
        start, end = utc(b.start_time), utc(b.end_time)
        if now >= end:
            if slot.detected_state == "occupied":
                b.status = "overstay"
                _notify(db, b.user_id, f"Booking #{b.id} on slot {slot.slot_number} has ended. "
                                       "Please vacate the slot.")
                events.append(f"overstay:{b.id}")
            else:
                b.status = "completed"
                events.append(f"completed:{b.id}")
        elif (now >= start + GRACE and b.arrived_at is None and slot.detected_state == "occupied"
              and b.reassigned_from is None):
            new = nearest_free_slot(db, b, slot)
            if new:
                b.reassigned_from, b.slot_id = slot.id, new.id
                _notify(db, b.user_id, f"Booking #{b.id}: slot {slot.slot_number} was taken by another car. "
                                       f"You have been moved to slot {new.slot_number}.")
                events.append(f"reassigned:{b.id}:{slot.id}->{new.id}")
            else:
                _notify(db, b.user_id, f"Booking #{b.id}: your slot is occupied and no free slot is "
                                       "available right now.", dedupe=True)
                events.append(f"blocked:{b.id}")
    db.commit()
    return events
