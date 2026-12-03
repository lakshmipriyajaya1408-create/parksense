from pathlib import Path
import logging

from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parents[1] / ".env")
load_dotenv(Path(__file__).resolve().parents[2] / ".env")

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from .database import Base, engine, ensure_columns
from .routers import users, slots, bookings, detection, notifications, live, predict, admin
from seed import ensure_seed_data

logger = logging.getLogger(__name__)


Base.metadata.create_all(bind=engine)
ensure_columns()

app = FastAPI(title="ParkSense AI")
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


@app.get("/")
def root():
    return {"status": "ok"}


FRONTEND = Path(__file__).resolve().parents[2] / "frontend"
STATIC_DIR = FRONTEND / "dist" if (FRONTEND / "dist").is_dir() else FRONTEND
if STATIC_DIR.is_dir():  # website at http://127.0.0.1:8000/app/
    app.mount("/app", StaticFiles(directory=STATIC_DIR, html=True), name="frontend")