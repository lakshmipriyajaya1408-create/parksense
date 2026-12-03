from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from ..database import SessionLocal
from .. import ws

router = APIRouter(tags=["live"])


@router.websocket("/ws/slots")
async def ws_slots(websocket: WebSocket, lot_id: int | None = None):
    """Live slot updates. Connect with ?lot_id=1 for one lot (a snapshot is sent first), or none for all lots."""
    await ws.manager.connect(websocket, lot_id)
    try:
        if lot_id:
            with SessionLocal() as db:
                await websocket.send_json(ws.snapshot(db, lot_id))
        while True:
            await websocket.receive_text()  # keeps the connection open; clients send nothing
    except WebSocketDisconnect:
        ws.manager.disconnect(websocket, lot_id)
