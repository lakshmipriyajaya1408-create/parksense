from pathlib import Path
import asyncio
import logging
from contextlib import asynccontextmanager

from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parents[1] / ".env")
load_dotenv(Path(__file__).resolve().parents[2] / ".env")

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy.exc import SQLAlchemyError
from .database import Base, SessionLocal, engine, ensure_columns
from .routers import users, slots, bookings, detection, notifications, live, predict, admin, whatsapp
from seed import ensure_seed_data
from .whatsapp import send_expiry_reminders

logger = logging.getLogger(__name__)


async def _expiry_notification_worker():
    while True:
        try:
            with SessionLocal() as db:
                await send_expiry_reminders(db)
        except SQLAlchemyError:
            logger.exception("Could not process WhatsApp expiry reminders")
        await asyncio.sleep(60)


@asynccontextmanager
async def lifespan(_app):
    task = asyncio.create_task(_expiry_notification_worker())
    try:
        yield
    finally:
        task.cancel()
        try:
            await task
        except asyncio.CancelledError:
            pass

Base.metadata.create_all(bind=engine)
ensure_columns()

app = FastAPI(title="ParkSense AI", lifespan=lifespan)
ensure_seed_data()
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:8000",
        "http://127.0.0.1:8000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(users.router)
app.include_router(slots.router)
app.include_router(bookings.router)
app.include_router(detection.router)
app.include_router(notifications.router)
app.include_router(live.router)
app.include_router(predict.router)
app.include_router(admin.router)
app.include_router(whatsapp.router)


@app.get("/")
def root():
    return {"status": "ok"}


FRONTEND = Path(__file__).resolve().parents[2] / "frontend"
STATIC_DIR = FRONTEND / "dist" if (FRONTEND / "dist").is_dir() else FRONTEND
if STATIC_DIR.is_dir():  # website at http://127.0.0.1:8000/app/
    app.mount("/app", StaticFiles(directory=STATIC_DIR, html=True), name="frontend")