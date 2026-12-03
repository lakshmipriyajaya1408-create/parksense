import sys
import logging
from pathlib import Path
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session
from ..database import get_db
from .. import models, schemas, auth, rules, ws, whatsapp

router = APIRouter(tags=["detection"])
logger = logging.getLogger(__name__)

AI_DIR = Path(__file__).resolve().parents[3] / "ai"


def _load_detector():
    """Loads OpenCV and the detector lazily so the API still starts if they are unavailable."""
    try:
        import cv2
        import numpy as np
        if str(AI_DIR) not in sys.path:
            sys.path.insert(0, str(AI_DIR))
        import detect
    except Exception as e:  # ImportError, blocked DLL, ...
        raise HTTPException(503, f"Detector unavailable: {e}")
    return cv2, np, detect


def _read_frame(cv2, np, image_bytes: bytes):
    frame = cv2.imdecode(np.frombuffer(image_bytes, np.uint8), cv2.IMREAD_COLOR)
    if frame is None:
        raise HTTPException(400, "Not a valid image")
    return frame


def _run_detector(image_bytes: bytes, slots: list[dict]) -> dict:
    cv2, np, detect = _load_detector()
    frame = _read_frame(cv2, np, image_bytes)
    try:
        return detect.detect_slots(frame, slots)
    except HTTPException:
        raise
    except Exception as e:  # missing weights, bad ONNX file, ...
        raise HTTPException(503, f"Detector failed: {e}")


def _run_predict(image_bytes: bytes) -> list:
    """Raw detections [(xyxy, class_id, score)] for one image. class 0 = vacant, 1 = occupied."""
    cv2, np, detect = _load_detector()
    frame = _read_frame(cv2, np, image_bytes)
    try:
        return detect.predict(frame)
    except Exception as e:
        raise HTTPException(503, f"Detector failed: {e}")


def order_into_rows(dets: list) -> list[list]:
    """Group detections into parking rows (top to bottom), each sorted left to right."""
    if not dets:
        return []
    heights = sorted(d[0][3] - d[0][1] for d in dets)
    tolerance = 0.6 * heights[len(heights) // 2]
    rows: list[dict] = []
    for d in sorted(dets, key=lambda d: (d[0][1] + d[0][3]) / 2):
        cy = (d[0][1] + d[0][3]) / 2
        if rows and abs(cy - rows[-1]["cy"]) <= tolerance:
            rows[-1]["items"].append(d)
            rows[-1]["cy"] = sum((i[0][1] + i[0][3]) / 2 for i in rows[-1]["items"]) / len(rows[-1]["items"])
        else:
            rows.append({"cy": cy, "items": [d]})
    return [sorted(r["items"], key=lambda d: (d[0][0] + d[0][2]) / 2) for r in rows]


def apply_detection(db: Session, slots: list[models.Slot], results: dict) -> list[dict]:
    out = []
    for s in slots:
        state = results.get(s.id, "unknown")
        if state not in ("occupied", "vacant"):
            state = "unknown"
        s.detected_state = state
        if state in ("occupied", "vacant"):
            db.add(models.OccupancyLog(slot_id=s.id, is_occupied=(state == "occupied")))
        out.append({"slot_id": s.id, "state": state})
    db.commit()
    return out


@router.post("/detect", response_model=list[schemas.DetectionOut])
async def detect(lot_id: int = Form(...), file: UploadFile = File(...),
                 db: Session = Depends(get_db), _admin=Depends(auth.admin_only)):
    if not db.get(models.ParkingLot, lot_id):
        raise HTTPException(404, "Lot not found")
    slots = db.query(models.Slot).filter_by(lot_id=lot_id).all()
    payload = [{"id": s.id, "box": s.polygon_coords} for s in slots]
    results = _run_detector(await file.read(), payload)
    out = apply_detection(db, slots, results)
    events = rules.process_lot(db, lot_id)  # auto-reassign, overstay, completion
    for event in events:
        if not event.startswith("reassigned:"):
            continue
        _, booking_id, move = event.split(":")
        previous_slot_id, _ = move.split("->")
        booking = db.get(models.Booking, int(booking_id))
        previous_slot = db.get(models.Slot, int(previous_slot_id))
        if not booking:
            continue
        try:
            await whatsapp.send_booking_event(
                db,
                booking,
                "slot_reassigned",
                previous_slot=previous_slot.slot_number if previous_slot else None,
            )
        except SQLAlchemyError:
            db.rollback()
            logger.exception("Could not record WhatsApp reassignment for booking %s", booking.id)
    await ws.push_lot(db, lot_id, events)
    return out


@router.post("/lots/from-image", response_model=schemas.LotFromImageOut, status_code=201)
async def lot_from_image(name: str = Form(...), file: UploadFile = File(...),
                         db: Session = Depends(get_db), _admin=Depends(auth.admin_only)):
    """Create a NEW lot whose slots are the boxes the model finds in a reference photo."""
    dets = _run_predict(await file.read())
    if not dets:
        raise HTTPException(
            400,
            "No parking bays were detected. Try a higher-resolution overhead photo with clearly visible bay markings.",
        )
    lot = models.ParkingLot(name=name, total_slots=len(dets))
    db.add(lot)
    db.flush()
    occupied = 0
    for r, row in enumerate(order_into_rows(dets), start=1):
        for c, (box, cls, _score) in enumerate(row, start=1):
            is_occ = cls == 1
            occupied += is_occ
            slot = models.Slot(lot_id=lot.id, slot_number=f"R{r}-{c:02d}",
                               polygon_coords=[round(v, 1) for v in box],
                               detected_state="occupied" if is_occ else "vacant")
            db.add(slot)
            db.flush()
            db.add(models.OccupancyLog(slot_id=slot.id, is_occupied=is_occ))
    db.commit()
    return schemas.LotFromImageOut(lot_id=lot.id, name=name, slots_created=len(dets),
                                   occupied=occupied, vacant=len(dets) - occupied)
