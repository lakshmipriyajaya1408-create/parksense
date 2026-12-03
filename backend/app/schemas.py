from datetime import datetime, timezone
from typing import Optional
from pydantic import BaseModel, ConfigDict, field_validator


def _as_utc(v):
    return v.replace(tzinfo=timezone.utc) if v is not None and v.tzinfo is None else v


class UserCreate(BaseModel):
    name: str
    email: str
    password: str


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    email: str
    role: str
    whatsapp_phone: Optional[str] = None
    whatsapp_consent: bool = False


class UserUpdate(BaseModel):
    name: str
    email: str
    whatsapp_phone: Optional[str] = None
    whatsapp_consent: Optional[bool] = None


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class LotOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    location: str
    total_slots: int
    base_price: float


class LotUpdate(BaseModel):
    name: Optional[str] = None
    location: Optional[str] = None
    base_price: Optional[float] = None


class SlotOut(BaseModel):
    id: int
    slot_number: str
    box: list[float]
    status: str  # free | reserved | occupied | unknown
    updated_at: datetime


class SlotCreate(BaseModel):
    slot_number: str
    detected_state: Optional[str] = "vacant"
    polygon_coords: Optional[list[float]] = [0.0, 0.0, 100.0, 100.0]


class SlotUpdate(BaseModel):
    slot_number: Optional[str] = None
    detected_state: Optional[str] = None
    polygon_coords: Optional[list[float]] = None


class BookingCreate(BaseModel):
    slot_id: int
    start_time: datetime
    end_time: datetime
    whatsapp_phone: Optional[str] = None
    whatsapp_consent: bool = False


class PaymentOrderCreate(BaseModel):
    slot_id: int
    start_time: datetime
    end_time: datetime
    whatsapp_phone: Optional[str] = None
    whatsapp_consent: bool = False


class PaymentVerify(BaseModel):
    booking_id: int
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str


class BookingOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    slot_id: int
    slot_number: Optional[str] = None
    lot_name: Optional[str] = None
    start_time: datetime
    end_time: datetime
    status: str  # pending | active | cancelled | completed | overstay
    price: float
    payment_status: str = "pending"
    razorpay_order_id: Optional[str] = None
    razorpay_payment_id: Optional[str] = None
    arrived_at: Optional[datetime] = None
    reassigned_from: Optional[int] = None

    @field_validator("start_time", "end_time", "arrived_at")
    @classmethod
    def _utc(cls, v):
        return _as_utc(v)


class PaymentVerifyOut(BookingOut):
    whatsapp_status: str = "not_opted_in"
    parking_pass_url: Optional[str] = None


class WhatsAppStatusOut(BaseModel):
    opted_in: bool
    status: str
    event_type: Optional[str] = None
    updated_at: Optional[datetime] = None


class DetectionOut(BaseModel):
    slot_id: int
    state: str  # occupied | vacant | unknown


class LotFromImageOut(BaseModel):
    lot_id: int
    name: str
    slots_created: int
    occupied: int
    vacant: int


class NotificationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    message: str
    created_at: datetime

    @field_validator("created_at")
    @classmethod
    def _utc(cls, v):
        return _as_utc(v)


from pydantic import Field


class SimulateIn(BaseModel):
    lot_id: int
    days: int = Field(28, ge=1, le=60)
    seed: int = 42
    replace: bool = True  # remove earlier simulated history for this lot first


class TrainIn(BaseModel):
    lot_id: int


class AvailabilityOut(BaseModel):
    lot_id: int
    at: datetime
    algorithm: str
    total_slots: int
    occupancy_rate: float
    expected_free_slots: float
    slot_id: Optional[int] = None
    slot_number: Optional[str] = None
    free_probability: Optional[float] = None


class QuoteOut(BaseModel):
    slot_id: int
    price: float
    hours: list[dict]


class TripPlannerIn(BaseModel):
    source: str = "My Current Location"
    destination: str
    travel_time_minutes: int = 25
    arrival_time: Optional[datetime] = None
    duration_hours: float = 2.0
    search_radius_km: Optional[float] = 2.0
    vehicle_type: Optional[str] = "Car"
    preference: Optional[str] = "Nearest + Affordable"


class TripLotRecommendation(BaseModel):
    lot_id: int
    name: str
    location: str
    distance_km: float
    travel_time_minutes: int
    eta: datetime
    predicted_occupancy: float
    predicted_free_slots: int
    current_vacant_slots: Optional[int] = None
    predicted_free_slots_at_eta: Optional[int] = None
    total_slots: int
    free_probability: float
    recommended_slot_id: Optional[int] = None
    recommended_slot_number: Optional[str] = None
    price_quote: float
    hourly_rate: float
    ai_score: int
    badge: str
    insights: str
    walking_distance_meters: Optional[int] = None
    walking_time_minutes: Optional[int] = None
    is_full: Optional[bool] = False
    status_label: Optional[str] = "Available"  # Full | Limited | Available
    verification_status: Optional[str] = "verified_camera"  # verified_camera | simulated_demo | unverified_sensor
    verification_label: Optional[str] = "🟢 Live YOLO Camera Verified"
    is_demo_scenario: Optional[bool] = False
    pedestrian_safety: Optional[str] = "Safe Walkway & Crossings"
    coords: Optional[list[float]] = None


class TripPlannerOut(BaseModel):
    source: str
    destination: str
    destination_coords: Optional[list[float]] = None
    source_coords: Optional[list[float]] = None
    eta: datetime
    duration_hours: float
    search_radius_km: Optional[float] = 2.0
    is_destination_parking_full: Optional[bool] = False
    all_nearby_full: Optional[bool] = False
    overflow_alert_message: Optional[str] = None
    ai_reasoning: Optional[str] = None
    demo_scenario_active: Optional[str] = None  # marina_beach | kapaleeshwarar_temple | None
    nearest_lot_name: Optional[str] = None
    recommended_lot_name: Optional[str] = None
    recommended_lot_id: Optional[int] = None
    closest_lot_id: Optional[int] = None
    recommended_walk_distance_meters: Optional[int] = 800
    recommended_walk_time_minutes: Optional[int] = 10
    recommended_drive_time_minutes: Optional[int] = 12
    recommendations: list[TripLotRecommendation]

