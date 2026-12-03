from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from ..database import get_db
from .. import models, schemas, auth

router = APIRouter(prefix="/notifications", tags=["notifications"])


@router.get("/me", response_model=list[schemas.NotificationOut])
def my_notifications(db: Session = Depends(get_db), user: models.User = Depends(auth.current_user)):
    return (db.query(models.Notification).filter_by(user_id=user.id)
            .order_by(models.Notification.id.desc()).all())
