from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from ..database import get_db
from .. import models, schemas, auth, whatsapp

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", response_model=schemas.UserOut, status_code=201)
def register(body: schemas.UserCreate, db: Session = Depends(get_db)):
    if db.query(models.User).filter_by(email=body.email).first():
        raise HTTPException(400, "Email already registered")
    user = models.User(name=body.name, email=body.email,
                       password_hash=auth.hash_password(body.password))
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@router.post("/login", response_model=schemas.Token)
def login(form: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    # Swagger's Authorize button sends the email in the "username" field
    user = db.query(models.User).filter_by(email=form.username).first()
    if not user or not auth.verify_password(form.password, user.password_hash):
        raise HTTPException(401, "Wrong email or password")
    return schemas.Token(access_token=auth.create_token(user.id))


@router.get("/me", response_model=schemas.UserOut)
def me(user: models.User = Depends(auth.current_user)):
    """Who am I? The frontend uses `role` to choose between the driver and admin portals."""
    return user


@router.patch("/me", response_model=schemas.UserOut)
def update_me(body: schemas.UserUpdate, user: models.User = Depends(auth.current_user), db: Session = Depends(get_db)):
    name = body.name.strip()
    email = body.email.strip().lower()
    if not name:
        raise HTTPException(400, "Name cannot be empty")
    if not email:
        raise HTTPException(400, "Email cannot be empty")

    existing = db.query(models.User).filter(models.User.email == email, models.User.id != user.id).first()
    if existing:
        raise HTTPException(400, "Email already registered")

    if body.whatsapp_phone is not None:
        if body.whatsapp_phone.strip():
            try:
                user.whatsapp_phone = f"+{whatsapp.normalize_phone(body.whatsapp_phone)}"
            except ValueError as exc:
                raise HTTPException(422, str(exc)) from exc
        else:
            user.whatsapp_phone = None
    if body.whatsapp_consent is not None:
        user.whatsapp_consent = body.whatsapp_consent
    if user.whatsapp_consent and not user.whatsapp_phone:
        raise HTTPException(422, "Enter a WhatsApp number before opting in.")

    user.name = name
    user.email = email
    db.commit()
    db.refresh(user)
    return user