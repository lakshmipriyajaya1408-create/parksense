from datetime import datetime, timedelta, timezone
import math
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from ..database import get_db
from .. import models, schemas, ml, pricing, rules

router = APIRouter(prefix="/predict", tags=["prediction"])


KNOWN_COORDS = {
    "chennai central": (13.0827, 80.2707),
    "central": (13.0827, 80.2707),
    "demo": (13.0827, 80.2707),
    "ambattur": (13.1143, 80.1548),
    "avadi": (13.1147, 80.1098),
    "pallavaram": (12.9676, 80.1491),
    "kilpauk": (13.0784, 80.2412),
    "dean": (13.0784, 80.2412),
    "airport": (12.9941, 80.1709),
    "north level": (12.9941, 80.1709),
    "meenambakkam": (12.9941, 80.1709),
    "velachery": (12.9815, 80.2180),
    "south beach road": (13.0435, 80.2790),
    "south": (12.9815, 80.2180),
    "guindy": (13.0067, 80.2026),
    "ijec": (13.0067, 80.2026),
    "tambaram": (12.9249, 80.1000),
    "west tambaram": (12.9249, 80.1000),
    "nungambakkam": (13.0569, 80.2425),
    "nugambakkam": (13.0569, 80.2425),
    "marina parking zone a": (13.0475, 80.2800),
    "marina parking zone b": (13.0435, 80.2790),
    "parkconnect": (13.0475, 80.2800),
    "beach road parking": (13.0510, 80.2815),
    "beach road": (13.0510, 80.2815),
    "marina beach": (13.0499, 80.2785),
    "marina": (13.0499, 80.2785),
    "t nagar smart parking": (13.0418, 80.2341),
    "pondy bazaar": (13.0400, 80.2330),
    "t nagar": (13.0418, 80.2341),
    "t. nagar": (13.0418, 80.2341),
    "anna nagar": (13.0850, 80.2101),
    "omr": (12.9010, 80.2279),
    "egmore": (13.0732, 80.2609),
    "ecr": (12.9107, 80.2508),
    "spencer plaza": (13.0629, 80.2590),
    "saidapet": (13.0213, 80.2231),
    "kk nagar": (13.0410, 80.1980),
    "perungudi": (12.9604, 80.2461),
    "thoraipakkam": (12.9416, 80.2362),
    "medavakkam": (12.9172, 80.1920),
    "korattur": (13.1081, 80.1835),
    "padi": (13.0965, 80.1845),
    "villivakkam": (13.1125, 80.2060),
    "kolathur": (13.1240, 80.2120),
    # Mylapore & Kapaleeshwarar Temple
    "kapaleeshwarar temple parking": (13.0338, 80.2690),
    "kapaleeshwarar": (13.0338, 80.2690),
    "kapaleeswarar": (13.0338, 80.2690),
    "kapaleeshwar": (13.0338, 80.2690),
    "kapaleeswar": (13.0338, 80.2690),
    "kapalleshwar": (13.0338, 80.2690),
    "kapaleshwar": (13.0338, 80.2690),
    "mylapore temple": (13.0338, 80.2690),
    "smartpark zone": (13.0338, 80.2690),
    "gateway parking": (13.0350, 80.2625),
    "mylapore parking zone a": (13.0350, 80.2625),
    "mylapore": (13.0338, 80.2690),
    "temple": (13.0338, 80.2690),
    "luz": (13.0372, 80.2660),
    "mandaveli": (13.0239, 80.2610),
    "alwarpet": (13.0345, 80.2498),
    "adyar": (13.0063, 80.2572),
    "besant nagar": (13.0002, 80.2714),
    "santhome": (13.0329, 80.2769),
    "san thome": (13.0329, 80.2769),
    "koyambedu": (13.0694, 80.1946),
    "vadapalani": (13.0506, 80.2124),
    "ashok nagar": (13.0375, 80.2122),
    "chromepet": (12.9516, 80.1419),
    "perambur": (13.1104, 80.2321),
    "phoenix marketcity": (12.9918, 80.2167),
    "phoenix mall": (12.9918, 80.2167),
    "express avenue": (13.0592, 80.2642),
    "ea mall": (13.0592, 80.2642),
    "iit madras": (12.9915, 80.2337),
    "thiruvanmiyur": (12.9830, 80.2594),
    "sholinganallur": (12.9010, 80.2279),
    "porur": (13.0382, 80.1565),
    "transit parking": (13.0510, 80.2815),
    "urbanpark": (13.0435, 80.2790),
    "parkpoint": (13.0418, 80.2341),
    "apollo hospital": (13.0583, 80.2520),
    "apollo": (13.0583, 80.2520),
    "greams road": (13.0583, 80.2520),
    "forum vijaya": (13.0506, 80.2104),
    "forum mall": (13.0506, 80.2104),
    "chennai airport": (12.9941, 80.1709),
    "airport": (12.9941, 80.1709),
    "kilpauk medical": (13.0784, 80.2435),
    "kilpauk": (13.0784, 80.2435),
    "dean medical": (13.0784, 80.2435),
    "central railway station": (13.0827, 80.2757),
    "chennai central": (13.0827, 80.2757),
    "central station": (13.0827, 80.2757),
    "central": (13.0827, 80.2757),
}


def _resolve_coords(text: str, fallback_index: int = 1) -> tuple[float, float]:
    low = (text or "").lower()
    for key, coords in KNOWN_COORDS.items():
        if key in low:
            return coords
    # Deterministic fallback coordinate around Chennai centre
    base_lat, base_lng = 13.06, 80.23
    angle = (fallback_index * 55) % 360
    dist_deg = 0.02 + ((fallback_index % 7) * 0.015)
    rad = math.radians(angle)
    return (base_lat + dist_deg * math.cos(rad), base_lng + dist_deg * math.sin(rad))


def _haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6371.0
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2.0) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2.0) ** 2
    return round(2.0 * r * math.atan2(math.sqrt(a), math.sqrt(1.0 - a)), 2)


@router.post("/trip-planner", response_model=schemas.TripPlannerOut)
def plan_trip(body: schemas.TripPlannerIn, db: Session = Depends(get_db)):
    """AI Destination & Travel Assistant: finds nearby parking lots, forecasts ETA vacancies,
    suggests optimal slots, and calculates pricing quotes."""
    lots = db.query(models.ParkingLot).all()
    if not lots:
        raise HTTPException(404, "No parking lots registered")

    now = datetime.now(timezone.utc)
    # Determine ETA: either explicit arrival_time or now + travel_time_minutes
    if body.arrival_time:
        eta = rules.utc(body.arrival_time)
        travel_mins = max(5, int((eta - now).total_seconds() // 60))
    else:
        travel_mins = max(5, int(body.travel_time_minutes))
        eta = now + timedelta(minutes=travel_mins)

    dest_coords = _resolve_coords(body.destination, 1)
    source_coords = _resolve_coords(body.source or "Current Location", 0)
    booking_end = eta + timedelta(hours=body.duration_hours)
    booked_slot_ids = {
        slot_id
        for (slot_id,) in db.query(models.Booking.slot_id).filter(
            models.Booking.status == "active",
            models.Booking.start_time < booking_end,
            models.Booking.end_time > eta,
        ).all()
    }

    # Detect Demonstration Scenarios A & B
    dest_lower = (body.destination or "").lower()
    is_demo_marina = any(k in dest_lower for k in ["marina", "marina beach", "beach road"])
    is_demo_temple = any(
        k in dest_lower
        for k in ["kapaleeshwar", "kapaleeswar", "kapalleshwar", "kapaleshwar", "mylapore temple"]
    )

    demo_scenario_active = None
    if is_demo_marina:
        demo_scenario_active = "marina_beach"
    elif is_demo_temple:
        demo_scenario_active = "kapaleeshwarar_temple"

    recommendations: list[schemas.TripLotRecommendation] = []

    for lot in lots:
        lot_coords = _resolve_coords(f"{lot.name} {lot.location}", lot.id)
        dist_km = _haversine_km(dest_coords[0], dest_coords[1], lot_coords[0], lot_coords[1])
        # Approximate driving time: city speed ~ 25 km/h + 3 min buffer
        drive_time_mins = max(3, int(dist_km * 2.4) + 3)

        slots = db.query(models.Slot).filter_by(lot_id=lot.id).order_by(models.Slot.id).all()
        if not slots:
            continue

        slot_ids = [s.id for s in slots]
        bundle = ml.load_bundle(lot.id)

        # Real live vacancy count
        real_vacant_slots = [s for s in slots if s.detected_state == "vacant"]
        available_slots = [s for s in real_vacant_slots if s.id not in booked_slot_ids]
        is_lot_full = (len(available_slots) == 0)

        # AI Prediction for ETA arrival time
        if bundle:
            p = ml.pm().predict_occupancy(bundle, slot_ids, eta, pricing.live_rate(slots), now)
            occ_rate = float(p.mean())
            available_slot_ids = {slot.id for slot in available_slots}
            available_indices = [
                index for index, slot in enumerate(slots) if slot.id in available_slot_ids
            ]
            free_slots = int(round(float((1 - p[available_indices]).sum()))) if available_indices else 0
            if available_indices:
                best_idx = min(available_indices, key=lambda index: p[index])
                rec_slot = slots[best_idx]
                slot_free_prob = round(float(1 - p[best_idx]), 3)
            else:
                rec_slot = slots[0]
                slot_free_prob = 0.05
        else:
            hour = eta.hour
            if 9 <= hour <= 12 or 17 <= hour <= 20:
                occ_rate = 0.72
            elif 13 <= hour <= 16:
                occ_rate = 0.54
            else:
                occ_rate = 0.28
            live = pricing.live_rate(slots)
            if live is not None:
                occ_rate = round(0.6 * occ_rate + 0.4 * live, 2)
            
            free_slots = len(available_slots)
            rec_slot = available_slots[0] if available_slots else slots[0]
            slot_free_prob = 0.05 if is_lot_full else round(max(0.2, 1.0 - occ_rate), 3)

        # Calculate pedestrian walking distance and time dynamically from lot to destination
        walk_dist_meters = max(80, int(dist_km * 1050))
        walk_mins = max(1, int(walk_dist_meters / 80))

        # Price quote for duration
        price_val, _ = pricing.quote(db, rec_slot, eta, booking_end, now)

        # Determine verification status and camera attribution
        is_demo_scenario = False
        total_slots_count = len(slots)
        current_vacant_count = len(real_vacant_slots)

        # Check for Demonstration Scenario Overrides
        if is_demo_marina and lot.id == 10:  # Transit Parking at Marina Beach
            is_demo_scenario = True
            total_slots_count = 20
            current_vacant_count = 0
            free_slots = 0
            is_lot_full = True
            occ_rate = 1.0
            status_label = "Full"
            ai_score = 10
            badge = "🔴 Destination Lot (100% Full)"
            verification_status = "simulated_demo"
            verification_label = "[DEMO SCENARIO] Simulation Stress-Test Data (0/20 Free)"
            insight_text = "Demonstration Scenario: Facility configured at 100% capacity (0/20 slots free)."
        elif is_demo_temple and lot.id == 8:  # SmartPark Zone at Kapaleeshwarar Temple
            is_demo_scenario = True
            total_slots_count = 15
            current_vacant_count = 0
            free_slots = 0
            is_lot_full = True
            occ_rate = 1.0
            status_label = "Full"
            ai_score = 10
            badge = "🔴 Destination Lot (100% Full)"
            verification_status = "simulated_demo"
            verification_label = "[DEMO SCENARIO] Simulation Stress-Test Data (0/15 Free)"
            insight_text = "Demonstration Scenario: Facility configured at 100% capacity (0/15 slots free)."
        else:
            # Genuine real data sources
            if lot.camera_source:
                verification_status = "verified_camera"
                verification_label = "🟢 Live YOLO Camera Verified"
            else:
                verification_status = "unverified_sensor"
                verification_label = "⚪ Availability Unverified (IoT Historical Model)"

            # Check Scenario 4: Parking available now but full at ETA
            is_full_at_eta = (free_slots == 0)
            if current_vacant_count > 0 and is_full_at_eta:
                status_label = "Full at ETA"
                ai_score = 25
                badge = "⚠️ High Congestion at ETA"
                insight_text = (
                    f"⚠️ High Demand Window: Currently {current_vacant_count} bays open, but predicted 100% full "
                    f"at your ETA ({eta.strftime('%I:%M %p')}). ParkSense AI recommends an alternative facility."
                )
            elif is_lot_full or free_slots == 0:
                status_label = "Full"
                ai_score = 10
                badge = "Parking Full"
                insight_text = "Parking full near destination. AI recommends navigating to nearby alternative."
            else:
                status_label = "Available" if free_slots >= 4 else "Limited"
                dist_penalty = min(50, dist_km * 6.0)
                occ_penalty = occ_rate * 30
                ai_score = int(max(30, min(99, 100 - dist_penalty - occ_penalty)))

                if dist_km <= 1.0 and occ_rate < 0.6:
                    badge = "Top AI Pick"
                elif dist_km <= 1.5:
                    badge = "AI Recommended"
                elif occ_rate < 0.4:
                    badge = "Max Vacancy"
                elif lot.base_price <= 20.0:
                    badge = "Best Value"
                else:
                    badge = "Nearby Facility"

                if occ_rate < 0.45:
                    avail_desc = f"Light traffic predicted. High probability ({int(slot_free_prob*100)}%) of empty bays"
                elif occ_rate < 0.75:
                    avail_desc = f"Moderate demand expected. {free_slots} slots available"
                else:
                    avail_desc = f"High demand window. Reserve early to lock in slot {rec_slot.slot_number}"

                insight_text = (
                    f"Walk {walk_dist_meters}m (~{walk_mins} mins) to destination. {avail_desc}. "
                    f"Recommended bay {rec_slot.slot_number} at ₹{lot.base_price}/hr."
                )

        ped_safety = "Well-Lit Pedestrian Corridor & Crosswalks" if dist_km <= 0.8 else "Direct Sidewalks & Footpaths"

        recommendations.append(
            schemas.TripLotRecommendation(
                lot_id=lot.id,
                name=lot.name,
                location=lot.location or lot.name,
                distance_km=dist_km,
                travel_time_minutes=drive_time_mins,
                eta=eta,
                predicted_occupancy=round(occ_rate, 3) if not is_lot_full else 1.0,
                predicted_free_slots=free_slots,
                current_vacant_slots=current_vacant_count,
                predicted_free_slots_at_eta=free_slots,
                total_slots=total_slots_count,
                free_probability=slot_free_prob,
                recommended_slot_id=rec_slot.id if free_slots > 0 else None,
                recommended_slot_number=rec_slot.slot_number if free_slots > 0 else "None",
                price_quote=round(price_val, 2),
                hourly_rate=lot.base_price,
                ai_score=ai_score,
                badge=badge,
                insights=insight_text,
                walking_distance_meters=walk_dist_meters,
                walking_time_minutes=walk_mins,
                is_full=is_lot_full,
                status_label=status_label,
                verification_status=verification_status,
                verification_label=verification_label,
                is_demo_scenario=is_demo_scenario,
                pedestrian_safety=ped_safety,
                coords=[lot_coords[0], lot_coords[1]],
            )
        )

    # Identify closest lot to destination
    closest_lot = min(recommendations, key=lambda r: r.distance_km) if recommendations else None
    is_closest_full = bool(closest_lot and (closest_lot.is_full or closest_lot.predicted_free_slots == 0))

    if closest_lot and is_closest_full:
        closest_lot.is_full = True
        closest_lot.status_label = "Full"
        closest_lot.badge = "🔴 Destination Lot (100% Full)"

    # Identify facilities predicted to have open slots at arrival time.
    search_rad = body.search_radius_km or 2.0
    avail_lots = [r for r in recommendations if not r.is_full and r.predicted_free_slots > 0]
    
    # Sort available alternatives by a composite score: proximity, slots, rate
    preference = (body.preference or "").strip().lower()
    if any(term in preference for term in ("cheapest", "lowest price", "budget", "least expensive")):
        avail_lots.sort(key=lambda r: (r.hourly_rate, r.distance_km, -r.predicted_free_slots))
    elif any(term in preference for term in ("most available", "more available", "maximum availability", "most slots")):
        avail_lots.sort(key=lambda r: (-r.predicted_free_slots, r.distance_km, r.hourly_rate))
    else:
        avail_lots.sort(key=lambda r: (r.distance_km, -r.predicted_free_slots, r.hourly_rate))
    best_avail = avail_lots[0] if avail_lots else None

    # Check Scenario 3: All nearby facilities within search radius are full
    nearby_in_radius = [r for r in recommendations if r.distance_km <= search_rad]
    all_nearby_full = bool(nearby_in_radius and all(r.is_full or r.predicted_free_slots == 0 for r in nearby_in_radius))

    # Filter recommendations for UI: nearby area (within search_radius_km or closest available)
    recommendations.sort(key=lambda r: (r.distance_km, -r.predicted_free_slots))
    nearby_recs = [r for r in recommendations if r.distance_km <= search_rad]
    if len(nearby_recs) < 3 or all_nearby_full:
        # Expand perimeter to ensure customer is never left with no options
        nearby_recs = [r for r in recommendations if r.distance_km <= max(search_rad, 5.0)][:6]

    # Organize final list:
    final_recs = []
    if is_closest_full and closest_lot:
        final_recs.append(closest_lot)
        if best_avail and best_avail.lot_id != closest_lot.lot_id:
            best_avail.badge = "⭐ AI Recommended Alternative"
            final_recs.append(best_avail)
    else:
        if best_avail:
            best_avail.badge = "⭐ Top AI Pick"
            final_recs.append(best_avail)
        if closest_lot and closest_lot not in final_recs:
            final_recs.append(closest_lot)

    for r in nearby_recs:
        if r not in final_recs:
            final_recs.append(r)

    # Keep both popular full destination lots visible when either demo location is searched.
    if demo_scenario_active:
        landmark_lot_id = 8 if is_demo_marina else 10
        landmark_lot = next(
            (r for r in recommendations if r.lot_id == landmark_lot_id and r.is_full),
            None,
        )
        if landmark_lot and landmark_lot not in final_recs:
            final_recs.append(landmark_lot)

    # Formulate exact customer guidance messages as specified in requirements
    if all_nearby_full and best_avail:
        overflow_alert_message = (
            "All immediate parking facilities around your destination are currently full. "
            "ParkSense AI has automatically expanded the search perimeter to locate verified available spaces."
        )
        ai_reasoning = (
            f"All parking within {search_rad}km of {body.destination} is full. "
            f"ParkSense AI expanded the perimeter and located {best_avail.name} "
            f"({best_avail.predicted_free_slots} slots available, {best_avail.distance_km} km away). "
            f"Please reserve your spot early to lock in your bay."
        )
    elif is_closest_full and best_avail:
        overflow_alert_message = (
            "Destination parking is currently FULL. Don't worry! "
            "ParkSense AI is searching for the best alternative parking near your destination."
        )
        ai_reasoning = (
            f"Parking directly near your destination ({closest_lot.name}) is currently FULL (0 slots). "
            f"ParkSense AI recommends {best_avail.name} as the best alternative "
            f"({best_avail.predicted_free_slots} available slots, {best_avail.walking_distance_meters}m walk, "
            f"~{best_avail.walking_time_minutes} mins, {best_avail.pedestrian_safety}). "
            f"Drive to the parking entrance, then follow the pedestrian route to your destination."
        )
    elif best_avail:
        overflow_alert_message = None
        ai_reasoning = (
            f"Parking is available at {best_avail.name} ({best_avail.predicted_free_slots} slots free). "
            f"Drive directly to the facility, then walk {best_avail.walking_distance_meters}m (~{best_avail.walking_time_minutes} mins) to destination."
        )
    else:
        overflow_alert_message = (
            "All nearby parking is currently full, and no available alternative was found in the expanded search area."
        )
        ai_reasoning = (
            "No parking slots are currently predicted to be available nearby. Please check again shortly."
        )

    rec_drive_time = best_avail.travel_time_minutes if best_avail else 12
    rec_walk_dist = best_avail.walking_distance_meters if best_avail else 800
    rec_walk_time = best_avail.walking_time_minutes if best_avail else 10

    return schemas.TripPlannerOut(
        source=body.source or "Current Location",
        destination=body.destination,
        destination_coords=[dest_coords[0], dest_coords[1]],
        source_coords=[source_coords[0], source_coords[1]],
        eta=eta,
        duration_hours=body.duration_hours,
        search_radius_km=search_rad,
        is_destination_parking_full=is_closest_full,
        all_nearby_full=all_nearby_full,
        overflow_alert_message=overflow_alert_message,
        ai_reasoning=ai_reasoning,
        demo_scenario_active=demo_scenario_active,
        nearest_lot_name=closest_lot.name if closest_lot else None,
        recommended_lot_name=best_avail.name if best_avail else None,
        recommended_lot_id=best_avail.lot_id if best_avail else None,
        closest_lot_id=closest_lot.lot_id if closest_lot else None,
        recommended_walk_distance_meters=rec_walk_dist,
        recommended_walk_time_minutes=rec_walk_time,
        recommended_drive_time_minutes=rec_drive_time,
        recommendations=final_recs,
    )


@router.get("/availability", response_model=schemas.AvailabilityOut)
def availability(lot_id: int, at: datetime | None = None, slot_id: int | None = None,
                 db: Session = Depends(get_db)):
    """Will a slot (or the lot) be free at time `at`? Defaults to now."""
    if not db.get(models.ParkingLot, lot_id):
        raise HTTPException(404, "Lot not found")
    bundle = ml.load_bundle(lot_id)
    if bundle is None:
        raise HTTPException(409, "No prediction model for this lot yet. An admin must simulate "
                                 "history and train it (POST /admin/simulate-history, /admin/train-prediction).")
    now = datetime.now(timezone.utc)
    when = rules.utc(at) if at else now
    slots = db.query(models.Slot).filter_by(lot_id=lot_id).order_by(models.Slot.id).all()
    ids = [s.id for s in slots]
    p = ml.pm().predict_occupancy(bundle, ids, when, pricing.live_rate(slots), now)
    out = schemas.AvailabilityOut(lot_id=lot_id, at=when, algorithm=bundle["kind"],
                                  total_slots=len(slots), occupancy_rate=round(float(p.mean()), 4),
                                  expected_free_slots=round(float((1 - p).sum()), 2))
    if slot_id is not None:
        if slot_id not in ids:
            raise HTTPException(404, "Slot not in this lot")
        i = ids.index(slot_id)
        out.slot_id, out.slot_number = slot_id, slots[i].slot_number
        out.free_probability = round(float(1 - p[i]), 4)
    return out


@router.get("/quote", response_model=schemas.QuoteOut)
def quote(slot_id: int, start: datetime, end: datetime, db: Session = Depends(get_db)):
    """Price preview for a booking window, with the per-hour multipliers."""
    slot = db.get(models.Slot, slot_id)
    if not slot:
        raise HTTPException(404, "Slot not found")
    start, end = rules.utc(start), rules.utc(end)
    if end <= start:
        raise HTTPException(400, "end must be after start")
    if end - start > pricing.timedelta(hours=24):
        raise HTTPException(400, "Bookings are limited to 24 hours")
    price, steps = pricing.quote(db, slot, start, end)
    return schemas.QuoteOut(slot_id=slot_id, price=price, hours=steps)
