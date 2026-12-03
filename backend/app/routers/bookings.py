import hashlib
import html
import hmac
import io
import logging
import os
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import HTMLResponse, Response
import qrcode
from qrcode.image.svg import SvgPathImage
import razorpay
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session
from ..database import get_db
from .. import models, schemas, auth, ws, pricing, whatsapp

router = APIRouter(prefix="/bookings", tags=["bookings"])
logger = logging.getLogger(__name__)

ARRIVE_EARLY = timedelta(minutes=15)
PAYMENT_HOLD = timedelta(minutes=15)


def razorpay_credentials():
    key_id = os.getenv("RAZORPAY_KEY_ID", "").strip()
    key_secret = os.getenv("RAZORPAY_KEY_SECRET", "").strip()
    if not key_id or not key_secret:
        raise HTTPException(
            503,
            "Razorpay is not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.",
        )
    return key_id, key_secret


def to_utc(dt: datetime) -> datetime:
    """Naive datetimes are treated as UTC; aware ones are converted to UTC."""
    return dt.replace(tzinfo=timezone.utc) if dt.tzinfo is None else dt.astimezone(timezone.utc)


def _populate_booking_out(b: models.Booking, db: Session) -> schemas.BookingOut:
    slot = db.get(models.Slot, b.slot_id)
    slot_num = slot.slot_number if slot else None
    lot_name = slot.lot.name if slot and slot.lot else None
    out = schemas.BookingOut.model_validate(b)
    out.slot_number = slot_num
    out.lot_name = lot_name
    return out


def _save_whatsapp_preferences(user, phone: str | None, consent: bool) -> None:
    if consent and (phone is None or not phone.strip()):
        raise HTTPException(422, "Enter your WhatsApp number when opting in.")
    if phone is not None and phone.strip():
        try:
            user.whatsapp_phone = f"+{whatsapp.normalize_phone(phone)}"
        except ValueError as exc:
            raise HTTPException(422, str(exc)) from exc
    user.whatsapp_consent = consent
    if user.whatsapp_consent and not user.whatsapp_phone:
        raise HTTPException(422, "Enter a WhatsApp number before opting in.")


def _find_pass_token(db: Session, token: str):
    token_hash = hashlib.sha256(token.encode("utf-8")).hexdigest()
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    return (
        db.query(models.ParkingPassToken)
        .filter(
            models.ParkingPassToken.token_hash == token_hash,
            models.ParkingPassToken.expires_at > now,
            models.ParkingPassToken.revoked_at.is_(None),
        )
        .first()
    )


def _qr_svg(pass_url: str) -> bytes:
    qr = qrcode.QRCode(box_size=8, border=4)
    qr.add_data(pass_url)
    qr.make(fit=True)
    image = qr.make_image(image_factory=SvgPathImage)
    buffer = io.BytesIO()
    image.save(buffer)
    return buffer.getvalue()


@router.get("/pass/{token}/qr")
def parking_pass_qr(token: str, db: Session = Depends(get_db)):
    pass_token = _find_pass_token(db, token)
    if not pass_token:
        raise HTTPException(404, "Parking pass link is invalid or expired")
    base_url = os.getenv("WHATSAPP_PUBLIC_BASE_URL", "").strip().rstrip("/")
    if not base_url:
        raise HTTPException(503, "Parking pass URL is not configured")
    pass_url = f"{base_url}/bookings/pass/{token}"
    return Response(
        content=_qr_svg(pass_url),
        media_type="image/svg+xml",
        headers={"Cache-Control": "no-store"},
    )


@router.get("/pass/{token}", response_class=HTMLResponse)
def parking_pass(token: str, db: Session = Depends(get_db)):
    pass_token = _find_pass_token(db, token)
    if not pass_token:
        raise HTTPException(404, "Parking pass link is invalid or expired")
    booking = db.get(models.Booking, pass_token.booking_id)
    slot = db.get(models.Slot, booking.slot_id) if booking else None
    lot = db.get(models.ParkingLot, slot.lot_id) if slot else None
    if not booking or not slot or not lot:
        raise HTTPException(404, "Parking pass details not found")
    base_url = html.escape(os.getenv("WHATSAPP_PUBLIC_BASE_URL", "").strip().rstrip("/"))
    values = {
        "id": html.escape(str(booking.id)),
        "lot": html.escape(lot.name),
        "location": html.escape(lot.location or lot.name),
        "slot": html.escape(slot.slot_number),
        "start": html.escape(whatsapp.format_booking_time(booking.start_time)),
        "end": html.escape(whatsapp.format_booking_time(booking.end_time)),
        "amount": html.escape(f"INR {booking.price:.2f}"),
        "status": html.escape(booking.payment_status.capitalize()),
        "token": html.escape(token),
        "base_url": base_url,
    }
    return HTMLResponse(
        content=(
            "<!doctype html><html lang='en'><meta charset='utf-8'>"
            "<meta name='viewport' content='width=device-width,initial-scale=1'>"
            "<title>ParkSense Digital Parking Pass</title>"
            "<body style='font:16px system-ui;background:#f1f5f9;padding:24px'>"
            "<main style='max-width:480px;margin:auto;background:white;border-radius:20px;padding:24px'>"
            "<h1>ParkSense Digital Parking Pass</h1>"
            f"<p><strong>Booking:</strong> #{values['id']}</p>"
            f"<p><strong>Parking:</strong> {values['lot']} — {values['location']}</p>"
            f"<p><strong>Slot:</strong> {values['slot']}</p>"
            f"<p><strong>Time:</strong> {values['start']} to {values['end']}</p>"
            f"<p><strong>Amount:</strong> {values['amount']} · {values['status']}</p>"
            f"<img alt='Secure parking QR pass' width='240' height='240' "
            f"src='{values['base_url']}/bookings/pass/{values['token']}/qr'>"
            "<p>Show this pass at the parking entrance.</p>"
            "</main></body></html>"
        ),
        headers={"Cache-Control": "no-store"},
    )


@router.post("", response_model=schemas.BookingOut, status_code=201)
async def create_booking(body: schemas.BookingCreate, db: Session = Depends(get_db),
                         user: models.User = Depends(auth.current_user_optional)):
    _save_whatsapp_preferences(user, body.whatsapp_phone, body.whatsapp_consent)
    start, end = to_utc(body.start_time), to_utc(body.end_time)
    if end <= start:
        raise HTTPException(400, "end_time must be after start_time")
    now = datetime.now(timezone.utc)
    if end <= now:
        raise HTTPException(400, "Booking window is in the past")
    if end - start > timedelta(hours=24):
        raise HTTPException(400, "Bookings are limited to 24 hours")
    slot = db.get(models.Slot, body.slot_id)
    if not slot:
        raise HTTPException(404, "Slot not found")

    past_active = db.query(models.Booking).filter(
        models.Booking.slot_id == slot.id,
        models.Booking.status == "active",
        models.Booking.end_time <= now,
    ).all()
    for past_booking in past_active:
        past_booking.status = "completed"
    if past_active:
        db.commit()

    clash = db.query(models.Booking).filter(
        models.Booking.slot_id == slot.id,
        models.Booking.status.in_(["active", "pending"]),
        models.Booking.start_time < end,
        models.Booking.end_time > start,
    ).first()
    if clash:
        raise HTTPException(409, "Slot already booked for an overlapping time")

    price, _ = pricing.quote(db, slot, start, end)
    booking = models.Booking(user_id=user.id, slot_id=slot.id, start_time=start, end_time=end, price=price)
    db.add(booking)
    db.commit()
    db.refresh(booking)
    await ws.push_lot(db, slot.lot_id)
    return _populate_booking_out(booking, db)


@router.post("/payment/order")
async def create_payment_order(
    body: schemas.PaymentOrderCreate,
    db: Session = Depends(get_db),
    user: models.User = Depends(auth.current_user_optional),
):
    _save_whatsapp_preferences(user, body.whatsapp_phone, body.whatsapp_consent)
    start, end = to_utc(body.start_time), to_utc(body.end_time)
    if end <= start:
        raise HTTPException(400, "end_time must be after start_time")
    now = datetime.now(timezone.utc)
    if end <= now:
        raise HTTPException(400, "Booking window is in the past")
    if end - start > timedelta(hours=24):
        raise HTTPException(400, "Bookings are limited to 24 hours")

    slot = db.get(models.Slot, body.slot_id)
    if not slot:
        raise HTTPException(404, "Slot not found")

    clash = db.query(models.Booking).filter(
        models.Booking.slot_id == slot.id,
        models.Booking.status.in_(["active", "pending"]),
        models.Booking.start_time < end,
        models.Booking.end_time > start,
    ).first()
    if clash:
        raise HTTPException(409, "Slot already booked or awaiting payment")

    price, _ = pricing.quote(db, slot, start, end)
    amount = int(round((price + 5) * 100))
    if amount <= 0:
        raise HTTPException(400, "Payment amount must be greater than zero")

    key_id, key_secret = razorpay_credentials()
    client = razorpay.Client(auth=(key_id, key_secret))
    try:
        order = client.order.create({
            "amount": amount,
            "currency": "INR",
            "receipt": f"booking-{user.id}-{slot.id}",
            "payment_capture": 1,
            "notes": {
                "slot_id": str(slot.id),
                "user_id": str(user.id),
            },
        })
    except Exception as exc:
        raise HTTPException(502, f"Could not create Razorpay order: {exc}") from exc

    booking = models.Booking(
        user_id=user.id,
        slot_id=slot.id,
        start_time=start,
        end_time=end,
        status="pending",
        payment_status="pending",
        price=round((price + 5), 2),
        razorpay_order_id=order["id"],
    )
    db.add(booking)
    db.commit()
    db.refresh(booking)

    return {
        "key_id": key_id,
        "amount": amount,
        "currency": "INR",
        "razorpay_order_id": order["id"],
        "booking": _populate_booking_out(booking, db),
    }


@router.post("/payment/verify", response_model=schemas.PaymentVerifyOut)
async def verify_payment(
    body: schemas.PaymentVerify,
    db: Session = Depends(get_db),
    user: models.User = Depends(auth.current_user_optional),
):
    _, key_secret = razorpay_credentials()
    payload = f"{body.razorpay_order_id}|{body.razorpay_payment_id}"
    expected = hmac.new(
        key_secret.encode("utf-8"),
        payload.encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()
    if not hmac.compare_digest(expected, body.razorpay_signature):
        raise HTTPException(400, "Invalid Razorpay payment signature")

    booking = db.get(models.Booking, body.booking_id)
    if not booking or booking.user_id != user.id:
        raise HTTPException(404, "Booking not found")
    if booking.razorpay_order_id != body.razorpay_order_id:
        raise HTTPException(400, "Payment order does not belong to this booking")
    if booking.status != "active" or booking.payment_status != "paid":
        booking.status = "active"
        booking.payment_status = "paid"
        booking.razorpay_payment_id = body.razorpay_payment_id
        db.commit()
        db.refresh(booking)
        slot = db.get(models.Slot, booking.slot_id)
        if slot:
            await ws.push_lot(db, slot.lot_id)

    pass_url = None
    try:
        pass_url = whatsapp.create_pass_link(db, booking)
    except ValueError:
        logger.info("Parking pass link unavailable; configure WHATSAPP_PUBLIC_BASE_URL")
    except SQLAlchemyError:
        db.rollback()
        logger.exception("Could not create a parking pass for paid booking %s", booking.id)

    whatsapp_status = "not_opted_in"
    if user.whatsapp_consent:
        try:
            whatsapp_status = await whatsapp.send_booking_event(
                db, booking, "booking_confirmed", pass_url=pass_url
            )
        except SQLAlchemyError:
            db.rollback()
            whatsapp_status = "failed"
            logger.exception("Could not record WhatsApp confirmation for booking %s", booking.id)

    result = schemas.PaymentVerifyOut.model_validate(_populate_booking_out(booking, db))
    result.whatsapp_status = whatsapp_status
    result.parking_pass_url = pass_url
    return result


@router.get("/{booking_id}/whatsapp-status", response_model=schemas.WhatsAppStatusOut)
def whatsapp_status(
    booking_id: int,
    db: Session = Depends(get_db),
    user: models.User = Depends(auth.current_user),
):
    booking = db.get(models.Booking, booking_id)
    if not booking or booking.user_id != user.id:
        raise HTTPException(404, "Booking not found")
    latest = (
        db.query(models.WhatsAppNotification)
        .filter_by(booking_id=booking_id)
        .order_by(models.WhatsAppNotification.updated_at.desc())
        .first()
    )
    return schemas.WhatsAppStatusOut(
        opted_in=bool(user.whatsapp_consent and user.whatsapp_phone),
        status=latest.status if latest else ("not_sent" if user.whatsapp_consent else "not_opted_in"),
        event_type=latest.event_type if latest else None,
        updated_at=latest.updated_at if latest else None,
    )


@router.get("/me", response_model=list[schemas.BookingOut])
def my_bookings(db: Session = Depends(get_db), user: models.User = Depends(auth.current_user)):
    rows = (db.query(models.Booking, models.Slot.slot_number, models.ParkingLot.name.label("lot_name"))
            .outerjoin(models.Slot, models.Booking.slot_id == models.Slot.id)
            .outerjoin(models.ParkingLot, models.Slot.lot_id == models.ParkingLot.id)
            .filter(models.Booking.user_id == user.id)
            .order_by(models.Booking.start_time.desc()).all())
    out = []
    for b, s_num, l_name in rows:
        item = schemas.BookingOut.model_validate(b)
        item.slot_number = s_num
        item.lot_name = l_name
        out.append(item)
    return out


@router.post("/{booking_id}/arrive", response_model=schemas.BookingOut)
def mark_arrived(booking_id: int, db: Session = Depends(get_db),
                 user: models.User = Depends(auth.current_user)):
    """The driver confirms arrival, so a car in their slot is not treated as 'taken by someone else'."""
    b = db.get(models.Booking, booking_id)
    if not b or b.user_id != user.id:
        raise HTTPException(404, "Booking not found")
    if b.status != "active":
        raise HTTPException(400, f"Booking is already {b.status}")
    now = datetime.now(timezone.utc)
    if not (to_utc(b.start_time) - ARRIVE_EARLY <= now < to_utc(b.end_time)):
        raise HTTPException(400, "You can only check in shortly before or during your booking")
    b.arrived_at = now
    db.commit()
    db.refresh(b)
    return _populate_booking_out(b, db)


@router.delete("/{booking_id}", response_model=schemas.BookingOut)
async def cancel_booking(booking_id: int, db: Session = Depends(get_db),
                         user: models.User = Depends(auth.current_user)):
    b = db.get(models.Booking, booking_id)
    if not b or b.user_id != user.id:
        raise HTTPException(404, "Booking not found")
    if b.status != "active":
        raise HTTPException(400, f"Booking is already {b.status}")
    b.status = "cancelled"
    now = datetime.now(timezone.utc)
    db.query(models.ParkingPassToken).filter(
        models.ParkingPassToken.booking_id == b.id,
        models.ParkingPassToken.revoked_at.is_(None),
    ).update({"revoked_at": now}, synchronize_session=False)
    db.commit()
    db.refresh(b)
    slot = db.get(models.Slot, b.slot_id)
    if slot:
        await ws.push_lot(db, slot.lot_id)
    try:
        await whatsapp.send_booking_event(db, b, "booking_cancelled")
    except SQLAlchemyError:
        db.rollback()
        logger.exception("Could not record WhatsApp cancellation for booking %s", b.id)
    return _populate_booking_out(b, db)
