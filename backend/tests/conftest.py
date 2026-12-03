import os
import tempfile
os.environ["DATABASE_URL"] = "sqlite:///./test.db"
os.environ["PREDICTION_DIR"] = tempfile.mkdtemp()

import pytest
from fastapi.testclient import TestClient
from app.database import Base, engine, SessionLocal
from app import models, auth, ml
from app.main import app


@pytest.fixture()
def client():
    for f in ml.weights_dir().glob('prediction_lot*.pkl'):
        f.unlink()
    ml._cache.clear()
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    lot = models.ParkingLot(name="T", total_slots=2, base_price=20.0)
    db.add(lot); db.flush()
    for i in range(2):
        db.add(models.Slot(lot_id=lot.id, slot_number=f"A{i+1}", polygon_coords=[0, 0, 10, 10],
                           detected_state="vacant"))
    db.add(models.User(name="Admin", email="admin@t.com",
                       password_hash=auth.hash_password("pw"), role="admin"))
    db.commit(); db.close()
    return TestClient(app)


def login(client, email, name="U", register=True):
    if register:
        client.post("/auth/register", json={"name": name, "email": email, "password": "pw"})
    r = client.post("/auth/login", data={"username": email, "password": "pw"})
    return {"Authorization": f"Bearer {r.json()['access_token']}"}
