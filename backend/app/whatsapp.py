import hashlib
import logging
import os
import re
import secrets
from datetime import datetime, timedelta, timezone
from urllib.parse import urlparse
from zoneinfo import ZoneInfo

import httpx
from sqlalchemy import select
from sqlalchemy.orm import Session

from . import models
from .rules import utc

logger = logging.getLogger(__name__)

EVENT_TEMPLATES = {
    "booking_confirmed": ("WHATSAPP_TEMPLATE_BOOKING_CONFIRMED", "parksense_booking_confirmed"),
    "booking_cancelled": ("WHATSAPP_TEMPLATE_BOOKING_CANCELLED", "parksense_booking_cancelled"),
    "slot_reassigned": ("WHATSAPP_TEMPLATE_SLOT_REASSIGNED", "parksense_slot_reassigned"),
    "booking_expiring": ("WHATSAPP_TEMPLATE_BOOKING_EXPIRING", "parksense_booking_expiring"),
}
LOCAL_TIMEZONE = ZoneInfo("Asia/Kolkata")


def normalize_phone(value: str) -> str:
    compact = re.sub(r"[^\d+]", "", value.strip())
    if not re.fullmatch(r"\+[1-9]\d{7,14}", compact):
        raise ValueError("Enter a valid phone number with country code, such as +919876543210.")
    return compact.lstrip("+")


def create_pass_link(db: Session, booking: models.Booking) -> str:
    base_url = os.getenv("WHATSAPP_PUBLIC_BASE_URL", "").strip().rstrip("/")
    parsed = urlparse(base_url)
    if parsed.scheme != "https" or not parsed.netloc:
        raise ValueError("Set WHATSAPP_PUBLIC_BASE_URL to a public HTTPS address.")

    raw_token = secrets.token_urlsafe(32)
    expires_at = utc(booking.end_time) + timedelta(days=1)
    db.add(models.ParkingPassToken(
        booking_id=booking.id,
        token_hash=hashlib.sha256(raw_token.encode("utf-8")).hexdigest(),
        expires_at=expires_at,
    ))
    db.commit()
    return f"{base_url}/bookings/pass/{raw_token}"


def format_booking_time(value: datetime) -> str:
    return utc(value).astimezone(LOCAL_TIMEZONE).strftime("%d %b %Y, %I:%M %p IST")


def _duration_label(booking: models.Booking) -> str:
    minutes = max(0, int((utc(booking.end_time) - utc(booking.start_time)).total_seconds() // 60))
    hours, remainder = divmod(minutes, 60)
    return f"{hours}h {remainder}m" if remainder else f"{hours}h"


def _template_values(
    event_type: str,
    booking: models.Booking,
    lot: models.ParkingLot,
    slot_number: str,
    details: dict | None,
    pass_url: str | None,
) -> list[str]:
    location = (lot.location or lot.name).strip()
    booking_time = (
        f"{format_booking_time(booking.start_time)} to "
        f"{format_booking_time(booking.end_time)}"
    )
    if event_type == "booking_confirmed":
        return [
            str(booking.id), location, slot_number, booking_time,
            _duration_label(booking), f"INR {booking.price:.2f}",
            booking.payment_status.capitalize(), pass_url or "",
        ]
    if event_type == "booking_cancelled":
        return [
            str(booking.id), location, slot_number, booking_time,
            booking.payment_status.capitalize(),
        ]
    if event_type == "slot_reassigned":
        details = details or {}
        return [
            str(booking.id), location, str(details.get("from_slot", "previous slot")),
            slot_number, booking_time,
        ]
    if event_type == "booking_expiring":
        return [
            str(booking.id), location, slot_number, format_booking_time(booking.end_time),
            str((details or {}).get("minutes_remaining", 15)),
        ]
    raise ValueError(f"Unsupported WhatsApp event: {event_type}")


def _twilio_message_body(event_type: str, values: list[str]) -> str:
    if event_type == "booking_confirmed":
        return (
            f"Your ParkSense AI parking reservation is confirmed!\n"
            f"Booking: #{values[0]}\n"
            f"Parking: {values[1]}\n"
            f"Slot: {values[2]}\n"
            f"Time: {values[3]}\n"
            f"Duration: {values[4]}\n"
            f"Amount: {values[5]} ({values[6]})\n"
            f"Digital Parking Pass: {values[7]}"
        )
    if event_type == "booking_cancelled":
        return (
            f"Your ParkSense AI reservation #{values[0]} at {values[1]} "
            f"(Slot {values[2]}, {values[3]}) has been cancelled. "
            f"Payment status: {values[4]}."
        )
    if event_type == "slot_reassigned":
        return (
            f"ParkSense AI update for booking #{values[0]} at {values[1]}: "
            f"your assigned slot moved from {values[2]} to {values[3]} ({values[4]})."
        )
    if event_type == "booking_expiring":
        return (
            f"ParkSense AI reminder for booking #{values[0]} at {values[1]} "
            f"(Slot {values[2]}): your reservation ends at {values[3]} "
            f"(in {values[4]} minutes). Please vacate or extend on time."
        )
    raise ValueError(f"Unsupported WhatsApp event: {event_type}")


async def _send_via_twilio(
    notification: models.WhatsAppNotification,
    phone: str,
    event_type: str,
    values: list[str],
) -> None:
    account_sid = os.getenv("TWILIO_ACCOUNT_SID", "").strip()
    auth_token = os.getenv("TWILIO_AUTH_TOKEN", "").strip()
    from_number = os.getenv("TWILIO_WHATSAPP_FROM", "whatsapp:+14155238886").strip()
    if not account_sid or not auth_token or not from_number:
        notification.status = "not_configured"
        notification.error_message = "Set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_WHATSAPP_FROM."
        return

    if not from_number.startswith("whatsapp:"):
        from_number = f"whatsapp:{from_number if from_number.startswith('+') else '+' + from_number}"

    url = f"https://api.twilio.com/2010-04-01/Accounts/{account_sid}/Messages.json"
    data = {
        "From": from_number,
        "To": f"whatsapp:+{phone}",
        "Body": _twilio_message_body(event_type, values),
    }
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            response = await client.post(url, data=data, auth=(account_sid, auth_token))
        if response.is_error:
            notification.status = "failed"
            notification.error_message = response.text[:1000]
        else:
            result = response.json()
            notification.provider_message_id = result["sid"]
            notification.status = "sent"
            notification.error_message = None
    except (httpx.HTTPError, ValueError, KeyError) as exc:
        notification.status = "failed"
        notification.error_message = str(exc)[:1000]


async def send_booking_event(
    db: Session,
    booking: models.Booking,
    event_type: str,
    *,
    previous_slot: str | None = None,
    pass_url: str | None = None,
    minutes_remaining: int = 15,
) -> str:
    user = db.get(models.User, booking.user_id)
    if not user or not user.whatsapp_consent or not user.whatsapp_phone:
        return "not_opted_in"

    try:
        phone = normalize_phone(user.whatsapp_phone)
    except ValueError:
        logger.warning("Skipping WhatsApp notification for user %s: invalid saved phone", user.id)
        return "invalid_phone"

    template_setting = EVENT_TEMPLATES.get(event_type)
    if not template_setting:
        raise ValueError(f"Unsupported WhatsApp event: {event_type}")
    env_name, default_template = template_setting
    template_name = os.getenv(env_name, default_template).strip()

    notification = db.execute(
        select(models.WhatsAppNotification).where(
            models.WhatsAppNotification.booking_id == booking.id,
            models.WhatsAppNotification.event_type == event_type,
        )
    ).scalar_one_or_none()
    if notification:
        return notification.status

    notification = models.WhatsAppNotification(
        booking_id=booking.id,
        user_id=user.id,
        event_type=event_type,
        recipient_phone=phone,
        template_name=template_name,
        status="pending",
    )
    db.add(notification)
    db.commit()
    db.refresh(notification)

    if event_type == "booking_confirmed" and not pass_url:
        try:
            pass_url = create_pass_link(db, booking)
        except ValueError as exc:
            notification.status = "not_configured"
            notification.error_message = str(exc)
            db.commit()
            return notification.status

    provider = os.getenv("WHATSAPP_PROVIDER", "meta").strip().lower()
    slot = db.get(models.Slot, booking.slot_id)
    lot = db.get(models.ParkingLot, slot.lot_id) if slot else None
    if not slot or not lot:
        notification.status = "failed"
        notification.error_message = "Booking parking details are unavailable."
        db.commit()
        return notification.status

    values = _template_values(
        event_type,
        booking,
        lot,
        slot.slot_number,
        {"from_slot": previous_slot, "minutes_remaining": minutes_remaining},
        pass_url,
    )

    if provider == "twilio":
        await _send_via_twilio(notification, phone, event_type, values)
        db.commit()
        return notification.status

    access_token = os.getenv("WHATSAPP_ACCESS_TOKEN", "").strip()
    phone_number_id = os.getenv("WHATSAPP_PHONE_NUMBER_ID", "").strip()
    if not access_token or not phone_number_id:
        notification.status = "not_configured"
        notification.error_message = "Set WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID."
        db.commit()
        return notification.status

    payload = {
        "messaging_product": "whatsapp",
        "recipient_type": "individual",
        "to": phone,
        "type": "template",
        "template": {
            "name": template_name,
            "language": {"code": os.getenv("WHATSAPP_TEMPLATE_LANGUAGE", "en_US")},
            "components": [{
                "type": "body",
                "parameters": [{"type": "text", "text": value} for value in values],
            }],
        },
    }
    api_version = os.getenv("WHATSAPP_GRAPH_API_VERSION", "").strip()
    if not api_version:
        notification.status = "not_configured"
        notification.error_message = "Set WHATSAPP_GRAPH_API_VERSION to a supported Meta Graph API version."
        db.commit()
        return notification.status

    url = f"https://graph.facebook.com/{api_version}/{phone_number_id}/messages"
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            response = await client.post(
                url,
                json=payload,
                headers={"Authorization": f"Bearer {access_token}"},
            )
        if response.is_error:
            notification.status = "failed"
            notification.error_message = response.text[:1000]
        else:
            result = response.json()
            notification.provider_message_id = result["messages"][0]["id"]
            notification.status = "sent"
            notification.error_message = None
    except (httpx.HTTPError, ValueError, KeyError, IndexError) as exc:
        notification.status = "failed"
        notification.error_message = str(exc)[:1000]
    db.commit()
    return notification.status


async def send_expiry_reminders(db: Session) -> None:
    now = datetime.now(timezone.utc)
    now_naive = now.replace(tzinfo=None)
    deadline = (now + timedelta(minutes=15)).replace(tzinfo=None)
    bookings = (
        db.query(models.Booking)
        .join(models.User, models.Booking.user_id == models.User.id)
        .filter(
            models.Booking.status == "active",
            models.Booking.end_time > now_naive,
            models.Booking.end_time <= deadline,
            models.User.whatsapp_consent.is_(True),
            models.User.whatsapp_phone.is_not(None),
        )
        .all()
    )
    for booking in bookings:
        await send_booking_event(db, booking, "booking_expiring", minutes_remaining=15)
