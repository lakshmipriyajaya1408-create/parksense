from collections import defaultdict
from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from ..database import get_db
from .. import ml, models, rules, schemas

router = APIRouter(prefix="/lots", tags=["lots"])


@router.get("", response_model=list[schemas.LotOut])
def list_lots(db: Session = Depends(get_db)):
    return db.query(models.ParkingLot).all()


@router.put("/{lot_id}", response_model=schemas.LotOut)
@router.patch("/{lot_id}", response_model=schemas.LotOut)
async def update_lot(lot_id: int, body: schemas.LotUpdate, db: Session = Depends(get_db)):
    lot = db.get(models.ParkingLot, lot_id)
    if not lot:
        raise HTTPException(404, "Lot not found")
    if body.name is not None and body.name.strip():
        lot.name = body.name.strip()
    if body.location is not None:
        lot.location = body.location.strip()
    if body.base_price is not None:
        lot.base_price = body.base_price
    db.commit()
    await _broadcast_lot(db, lot_id)
    return lot


def slot_status(slot: models.Slot, booked_ids: set[int]) -> str:
    if slot.detected_state == "occupied":
        return "occupied"
    if slot.detected_state == "vacant":
        return "reserved" if slot.id in booked_ids else "free"
    return "unknown"


def lot_slot_views(db: Session, lot_id: int) -> list[schemas.SlotOut]:
    now = datetime.now(timezone.utc)
    slots = db.query(models.Slot).filter_by(lot_id=lot_id).order_by(models.Slot.id).all()
    booked = {b.slot_id for b in db.query(models.Booking).filter(
        models.Booking.status == "active",
        models.Booking.start_time <= now,
        models.Booking.end_time > now,
    )}
    return [schemas.SlotOut(id=s.id, slot_number=s.slot_number, box=s.polygon_coords,
                            status=slot_status(s, booked), updated_at=s.updated_at)
            for s in slots]


@router.get("/{lot_id}/slots", response_model=list[schemas.SlotOut])
def lot_slots(lot_id: int, db: Session = Depends(get_db)):
    if not db.get(models.ParkingLot, lot_id):
        raise HTTPException(404, "Lot not found")
    return lot_slot_views(db, lot_id)


@router.get("/insights")
def public_insights(
    days: int = Query(14, ge=1, le=90),
    lot_id: int | None = None,
    db: Session = Depends(get_db),
):
    """Return public lot aggregates and recent hourly occupancy, without booking details."""
    now = datetime.now(timezone.utc)
    if lot_id is not None and not db.get(models.ParkingLot, lot_id):
        raise HTTPException(404, "Lot not found")
    lots = db.query(models.ParkingLot).order_by(models.ParkingLot.name).all()

    slots = db.query(models.Slot).order_by(models.Slot.id).all()
    booked_slot_ids = {
        slot_id for (slot_id,) in db.query(models.Booking.slot_id).filter(
            models.Booking.status == "active",
            models.Booking.start_time <= now,
            models.Booking.end_time > now,
        ).all()
    }

    slots_by_lot: dict[int, list[models.Slot]] = defaultdict(list)
    for slot in slots:
        slots_by_lot[slot.lot_id].append(slot)

    locations = []
    for lot in lots:
        counts = defaultdict(int)
        lot_slots = slots_by_lot[lot.id]
        for slot in lot_slots:
            counts[slot_status(slot, booked_slot_ids)] += 1
        locations.append({
            "id": lot.id,
            "name": lot.name,
            "location": lot.location,
            "hourly_rate": lot.base_price,
            "total": len(lot_slots),
            "available": counts["free"],
            "reserved": counts["reserved"],
            "occupied": counts["occupied"],
            "unknown": counts["unknown"],
            "utilization_percent": round(
                ((counts["reserved"] + counts["occupied"]) / len(lot_slots)) * 100
            ) if lot_slots else 0,
        })

    cutoff = now - timedelta(days=days)
    logs_query = (
        db.query(models.OccupancyLog.timestamp, models.OccupancyLog.is_occupied,
                 models.OccupancyLog.simulated)
        .join(models.Slot, models.OccupancyLog.slot_id == models.Slot.id)
        .filter(models.OccupancyLog.timestamp >= cutoff)
    )
    if lot_id is not None:
        logs_query = logs_query.filter(models.Slot.lot_id == lot_id)
    logs = logs_query.all()

    offset = ml.local_offset()
    by_hour = [{"occupied": 0, "samples": 0, "simulated": 0, "real": 0} for _ in range(24)]
    for timestamp, is_occupied, simulated in logs:
        hour = (rules.utc(timestamp) + offset).hour
        by_hour[hour]["occupied"] += int(bool(is_occupied))
        by_hour[hour]["samples"] += 1
        by_hour[hour]["simulated" if simulated else "real"] += 1

    hourly_occupancy = [
        {
            "hour": hour,
            "occupancy_percent": round((counts["occupied"] / counts["samples"]) * 100)
            if counts["samples"] else None,
            "sample_count": counts["samples"],
            "real_sample_count": counts["real"],
            "simulated_sample_count": counts["simulated"],
        }
        for hour, counts in enumerate(by_hour)
    ]

    return {
        "days": days,
        "lot_id": lot_id,
        "locations": locations,
        "hourly_occupancy": hourly_occupancy,
        "history": {
            "real_samples": sum(item["real"] for item in by_hour),
            "simulated_samples": sum(item["simulated"] for item in by_hour),
        },
    }


async def _broadcast_lot(db: Session, lot_id: int):
    try:
        from .. import ws
        await ws.push_lot(db, lot_id, [])
    except Exception:
        pass


@router.post("/{lot_id}/slots", response_model=schemas.SlotOut)
async def create_slot(lot_id: int, body: schemas.SlotCreate, db: Session = Depends(get_db)):
    lot = db.get(models.ParkingLot, lot_id)
    if not lot:
        raise HTTPException(404, "Lot not found")

    # Check for duplicate slot number in the same lot
    existing = db.query(models.Slot).filter_by(lot_id=lot_id, slot_number=body.slot_number.strip()).first()
    if existing:
        raise HTTPException(400, f"Slot {body.slot_number} already exists in this lot")

    slot = models.Slot(
        lot_id=lot_id,
        slot_number=body.slot_number.strip(),
        polygon_coords=body.polygon_coords or [0.0, 0.0, 100.0, 100.0],
        detected_state=body.detected_state or "vacant",
        updated_at=datetime.now(timezone.utc),
    )
    db.add(slot)
    db.flush()

    # Add occupancy log entry
    is_occ = slot.detected_state == "occupied"
    db.add(models.OccupancyLog(slot_id=slot.id, is_occupied=is_occ))

    # Keep total_slots in sync
    lot.total_slots = db.query(models.Slot).filter_by(lot_id=lot_id).count()
    db.commit()

    await _broadcast_lot(db, lot_id)

    # Return created slot view
    now = datetime.now(timezone.utc)
    booked = {b.slot_id for b in db.query(models.Booking).filter(
        models.Booking.status == "active",
        models.Booking.start_time <= now,
        models.Booking.end_time > now,
    )}
    return schemas.SlotOut(
        id=slot.id,
        slot_number=slot.slot_number,
        box=slot.polygon_coords,
        status=slot_status(slot, booked),
        updated_at=slot.updated_at
    )


@router.put("/{lot_id}/slots/{slot_id}", response_model=schemas.SlotOut)
async def update_slot(lot_id: int, slot_id: int, body: schemas.SlotUpdate, db: Session = Depends(get_db)):
    lot = db.get(models.ParkingLot, lot_id)
    if not lot:
        raise HTTPException(404, "Lot not found")

    slot = db.query(models.Slot).filter_by(id=slot_id, lot_id=lot_id).first()
    if not slot:
        raise HTTPException(404, f"Slot {slot_id} not found in this lot")

    if body.slot_number is not None:
        new_num = body.slot_number.strip()
        if new_num != slot.slot_number:
            dup = db.query(models.Slot).filter(
                models.Slot.lot_id == lot_id,
                models.Slot.slot_number == new_num,
                models.Slot.id != slot_id
            ).first()
            if dup:
                raise HTTPException(400, f"Slot {new_num} already exists in this lot")
            slot.slot_number = new_num

    if body.detected_state is not None:
        new_state = body.detected_state.strip().lower()
        if new_state in ["vacant", "occupied", "unknown"]:
            if slot.detected_state != new_state:
                slot.detected_state = new_state
                is_occ = new_state == "occupied"
                db.add(models.OccupancyLog(slot_id=slot.id, is_occupied=is_occ))

    if body.polygon_coords is not None:
        slot.polygon_coords = body.polygon_coords

    slot.updated_at = datetime.now(timezone.utc)
    db.commit()

    await _broadcast_lot(db, lot_id)

    now = datetime.now(timezone.utc)
    booked = {b.slot_id for b in db.query(models.Booking).filter(
        models.Booking.status == "active",
        models.Booking.start_time <= now,
        models.Booking.end_time > now,
    )}
    return schemas.SlotOut(
        id=slot.id,
        slot_number=slot.slot_number,
        box=slot.polygon_coords,
        status=slot_status(slot, booked),
        updated_at=slot.updated_at
    )


@router.delete("/{lot_id}/slots/{slot_id}")
async def delete_slot(lot_id: int, slot_id: int, db: Session = Depends(get_db)):
    lot = db.get(models.ParkingLot, lot_id)
    if not lot:
        raise HTTPException(404, "Lot not found")

    slot = db.query(models.Slot).filter_by(id=slot_id, lot_id=lot_id).first()
    if not slot:
        raise HTTPException(404, f"Slot {slot_id} not found in this lot")

    slot_number = slot.slot_number

    # Clean up associated occupancy logs and bookings to satisfy foreign key constraints
    db.query(models.OccupancyLog).filter_by(slot_id=slot.id).delete(synchronize_session=False)
    db.query(models.Booking).filter_by(slot_id=slot.id).delete(synchronize_session=False)

    db.delete(slot)
    db.flush()

    # Keep total_slots in sync
    lot.total_slots = db.query(models.Slot).filter_by(lot_id=lot_id).count()
    db.commit()

    await _broadcast_lot(db, lot_id)

    return {
        "ok": True,
        "message": f"Slot {slot_number} deleted successfully",
        "lot_id": lot_id,
        "slot_id": slot_id,
        "new_total_slots": lot.total_slots
    }
