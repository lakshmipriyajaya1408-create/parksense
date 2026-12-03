import hashlib
import hmac
import json
import os
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response
from sqlalchemy.orm import Session

from .. import models
from ..database import get_db

router = APIRouter(prefix="/whatsapp", tags=["whatsapp"])


@router.get("/webhook")
def verify_webhook(
    mode: str | None = Query(default=None, alias="hub.mode"),
    verify_token: str | None = Query(default=None, alias="hub.verify_token"),
    challenge: str | None = Query(default=None, alias="hub.challenge"),
):
    expected = os.getenv("WHATSAPP_WEBHOOK_VERIFY_TOKEN", "").strip()
    if (
        mode != "subscribe"
        or not expected
        or not verify_token
        or not hmac.compare_digest(expected, verify_token)
        or challenge is None
    ):
        raise HTTPException(403, "Webhook verification failed")
    return Response(content=challenge, media_type="text/plain")


@router.post("/webhook")
async def receive_webhook(request: Request, db: Session = Depends(get_db)):
    app_secret = os.getenv("WHATSAPP_APP_SECRET", "").strip()
    signature = request.headers.get("X-Hub-Signature-256", "")
    if not app_secret or not signature.startswith("sha256="):
        raise HTTPException(401, "Webhook signature is missing or not configured")

    body = await request.body()
    expected = "sha256=" + hmac.new(
        app_secret.encode("utf-8"), body, hashlib.sha256
    ).hexdigest()
    if not hmac.compare_digest(expected, signature):
        raise HTTPException(401, "Invalid webhook signature")

    try:
        payload = json.loads(body)
    except json.JSONDecodeError as exc:
        raise HTTPException(400, "Invalid webhook JSON") from exc

    changed = 0
    for entry in payload.get("entry", []):
        for change in entry.get("changes", []):
            value = change.get("value", {})
            for status in value.get("statuses", []):
                message_id = status.get("id")
                state = status.get("status")
                if not message_id or state not in {"sent", "delivered", "read", "failed"}:
                    continue
                notification = (
                    db.query(models.WhatsAppNotification)
                    .filter_by(provider_message_id=message_id)
                    .first()
                )
                if not notification:
                    continue
                status_order = {"sent": 1, "delivered": 2, "read": 3}
                if notification.status != "failed" and (
                    state == "failed"
                    or status_order.get(state, 0) >= status_order.get(notification.status, 0)
                ):
                    notification.status = state
                    notification.updated_at = datetime.now(timezone.utc)
                if state == "failed":
                    notification.error_message = json.dumps(status.get("errors", []))[:1000]
                changed += 1
    if changed:
        db.commit()
    return {"received": True, "updated": changed}
