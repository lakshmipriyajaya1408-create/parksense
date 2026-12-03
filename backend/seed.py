from app.database import SessionLocal, Base, engine
from app import models, auth


def ensure_seed_data():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        if not db.query(models.ParkingLot).first():
            lot = models.ParkingLot(name="Demo Lot", location="Chennai", total_slots=6)
            db.add(lot)
            db.flush()
            for i in range(6):
                x = 50 + i * 120
                db.add(models.Slot(lot_id=lot.id, slot_number=f"A{i+1}",
                                   polygon_coords=[x, 100, x + 100, 220], detected_state="vacant"))
            db.commit()

        admin = db.query(models.User).filter_by(email="admin@parksense.com").first()
        if admin:
            admin.password_hash = auth.hash_password("admin123")
            admin.role = "admin"
            db.commit()
        else:
            db.add(models.User(name="Admin", email="admin@parksense.com",
                               password_hash=auth.hash_password("admin123"), role="admin"))
            db.commit()
    finally:
        db.close()


if __name__ == "__main__":
    ensure_seed_data()
    print("seeded")
