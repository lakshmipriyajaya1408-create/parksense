"""Demand-based dynamic pricing: each hour of a booking is priced from predicted lot occupancy."""
from datetime import datetime, timedelta, timezone
from sqlalchemy.orm import Session
from . import models, ml

HOUR = timedelta(hours=1)


def multiplier(occupancy: float) -> float:
    if occupancy < 0.3:
        return 0.8   # quiet: discount
    if occupancy < 0.6:
        return 1.0
    if occupancy < 0.8:
        return 1.25
    return 1.5       # nearly full: surge


def live_rate(slots: list[models.Slot]):
    seen = [s for s in slots if s.detected_state in ("occupied", "vacant")]
    return sum(s.detected_state == "occupied" for s in seen) / len(seen) if seen else None


def quote(db: Session, slot: models.Slot, start: datetime, end: datetime, now: datetime | None = None):
    """Returns (price, per-hour breakdown). Without a trained model the price is flat."""
    lot = slot.lot
    now = now or datetime.now(timezone.utc)
    bundle = ml.load_bundle(lot.id)
    ids, lr, mod = [], None, None
    if bundle:
        lot_slots = db.query(models.Slot).filter_by(lot_id=lot.id).all()
        ids, lr, mod = [s.id for s in lot_slots], live_rate(lot_slots), ml.pm()
    total, steps, t = 0.0, [], start
    while t < end:
        nxt = min(t + HOUR, end)
        occ, mult = None, 1.0
        if bundle:
            occ = float(mod.predict_occupancy(bundle, ids, t, lr, now).mean())
            mult = multiplier(occ)
        total += lot.base_price * (nxt - t).total_seconds() / 3600 * mult
        steps.append({"start": t.isoformat(), "multiplier": mult,
                      "predicted_occupancy": None if occ is None else round(occ, 3)})
        t = nxt
    return round(total, 2), steps
