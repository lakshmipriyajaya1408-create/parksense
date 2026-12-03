from collections import defaultdict
from fastapi import WebSocket
from sqlalchemy.orm import Session
from .routers.slots import lot_slot_views


class Manager:
    """Keeps WebSocket clients per lot. Key 0 means 'all lots'."""

    def __init__(self):
        self.conns: dict[int, set[WebSocket]] = defaultdict(set)

    async def connect(self, ws: WebSocket, lot_id: int | None):
        await ws.accept()
        self.conns[lot_id or 0].add(ws)

    def disconnect(self, ws: WebSocket, lot_id: int | None):
        self.conns[lot_id or 0].discard(ws)

    async def broadcast(self, lot_id: int, payload: dict):
        for ws in list(self.conns[lot_id] | self.conns[0]):
            try:
                await ws.send_json(payload)
            except Exception:
                self.disconnect(ws, lot_id)
                self.disconnect(ws, None)


manager = Manager()


def snapshot(db: Session, lot_id: int, events: list[str] | None = None) -> dict:
    return {"type": "slots", "lot_id": lot_id, "events": events or [],
            "slots": [s.model_dump(mode="json") for s in lot_slot_views(db, lot_id)]}


async def push_lot(db: Session, lot_id: int, events: list[str] | None = None):
    await manager.broadcast(lot_id, snapshot(db, lot_id, events))
