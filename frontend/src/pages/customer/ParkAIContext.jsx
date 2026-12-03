import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { parkingApi } from '../../api/parkingApi';
import { predictionApi } from '../../api/predictionApi';
import { bookingApi } from '../../api/bookingApi';
import { getBookingDateOptions } from '../../utils/bookingDates';

const ParkAIContext = createContext(null);

const FALLBACK_DESTINATION_COORDS = {
  'marina beach': { lat: 13.0500, lng: 80.2824 },
  'kapaleeshwarar temple': { lat: 13.0339, lng: 80.2694 },
  'kapaleeshwar temple': { lat: 13.0339, lng: 80.2694 },
  'kapaleeswarar temple': { lat: 13.0339, lng: 80.2694 },
  'kapalleshwar temple': { lat: 13.0339, lng: 80.2694 },
  'kapaleshwar temple': { lat: 13.0339, lng: 80.2694 },
  'chennai central': { lat: 13.0827, lng: 80.2707 },
  't nagar': { lat: 13.0418, lng: 80.2341 },
  'anna nagar': { lat: 13.0850, lng: 80.2101 },
  velachery: { lat: 12.9815, lng: 80.2180 },
  adyar: { lat: 13.0012, lng: 80.2565 },
  mylapore: { lat: 13.0339, lng: 80.2694 },
  nungambakkam: { lat: 13.0604, lng: 80.2496 },
  egmore: { lat: 13.0732, lng: 80.2609 },
  vadapalani: { lat: 13.0506, lng: 80.2124 },
  tambaram: { lat: 12.9249, lng: 80.1000 },
  porur: { lat: 13.0382, lng: 80.1565 },
  omr: { lat: 12.9010, lng: 80.2279 },
  'apollo hospital': { lat: 13.0583, lng: 80.2520 },
  'kilpauk medical': { lat: 13.0784, lng: 80.2435 },
  'forum vijaya': { lat: 13.0506, lng: 80.2104 },
  'express avenue': { lat: 13.0592, lng: 80.2642 },
  'besant nagar': { lat: 13.0002, lng: 80.2719 },
  thiruvanmiyur: { lat: 12.9830, lng: 80.2594 },
  'chennai airport': { lat: 12.9941, lng: 80.1709 },
  meenambakkam: { lat: 12.9941, lng: 80.1709 },
  chromepet: { lat: 12.9516, lng: 80.1419 },
  'ashok nagar': { lat: 13.0375, lng: 80.2122 },
  sholinganallur: { lat: 12.9010, lng: 80.2279 },
  perambur: { lat: 13.1104, lng: 80.2321 },
  guindy: { lat: 13.0067, lng: 80.2206 },
  ambattur: { lat: 13.1143, lng: 80.1548 },
  avadi: { lat: 13.1147, lng: 80.1098 },
  pallavaram: { lat: 12.9676, lng: 80.1491 },
  ecr: { lat: 12.9107, lng: 80.2508 },
  'spencer plaza': { lat: 13.0629, lng: 80.2590 },
  saidapet: { lat: 13.0213, lng: 80.2231 },
  'kk nagar': { lat: 13.0410, lng: 80.1980 },
  perungudi: { lat: 12.9604, lng: 80.2461 },
  thoraipakkam: { lat: 12.9416, lng: 80.2362 },
  medavakkam: { lat: 12.9172, lng: 80.1920 },
  korattur: { lat: 13.1081, lng: 80.1835 },
  padi: { lat: 13.0965, lng: 80.1845 },
  villivakkam: { lat: 13.1125, lng: 80.2060 },
  kolathur: { lat: 13.1240, lng: 80.2120 },
};

function getFallbackDestinationCoords(destination) {
  const query = destination.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const match = Object.entries(FALLBACK_DESTINATION_COORDS).find(([name]) => query.includes(name));
  return match?.[1] || FALLBACK_DESTINATION_COORDS['chennai central'];
}

function distanceBetweenCoords(from, to) {
  const radians = (degrees) => (degrees * Math.PI) / 180;
  const latitudeDelta = radians(to.lat - from.lat);
  const longitudeDelta = radians(to.lng - from.lng);
  const latitude = radians(from.lat);
  const targetLatitude = radians(to.lat);
  const a = Math.sin(latitudeDelta / 2) ** 2
    + Math.cos(latitude) * Math.cos(targetLatitude) * Math.sin(longitudeDelta / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

const FALLBACK_PARKING_LOTS = [
  { lot_id: 1, name: 'Chennai Central IoT Hub', location: 'Chennai Central Station', total_slots: 6, predicted_free_slots: 6, hourly_rate: 40, coords: { lat: 13.0827, lng: 80.2707 } },
  { lot_id: 2, name: 'Dean Medical IoT Station', location: 'Kilpauk Medical', total_slots: 101, predicted_free_slots: 31, hourly_rate: 30, coords: { lat: 13.0784, lng: 80.2412 } },
  { lot_id: 3, name: 'Airport North Level IoT Deck', location: 'Chennai Airport', total_slots: 175, predicted_free_slots: 47, hourly_rate: 50, coords: { lat: 12.9941, lng: 80.1709 } },
  { lot_id: 4, name: 'Velachery South IoT Mall', location: 'Velachery', total_slots: 9, predicted_free_slots: 4, hourly_rate: 30, coords: { lat: 12.9815, lng: 80.2180 } },
  { lot_id: 5, name: 'Guindy IJEC Smart IoT Park', location: 'Guindy', total_slots: 9, predicted_free_slots: 4, hourly_rate: 25, coords: { lat: 13.0067, lng: 80.2026 } },
  { lot_id: 6, name: 'West Tambaram Smart IoT Station', location: 'Tambaram', total_slots: 9, predicted_free_slots: 4, hourly_rate: 20, coords: { lat: 12.9249, lng: 80.1000 } },
  { lot_id: 7, name: 'Nungambakkam Commercial IoT Hub', location: 'Nungambakkam High Road', total_slots: 101, predicted_free_slots: 29, hourly_rate: 35, coords: { lat: 13.0569, lng: 80.2425 } },
  { lot_id: 8, name: 'SmartPark Zone', location: 'Kapaleeshwarar Temple', total_slots: 6, predicted_free_slots: 0, hourly_rate: 15, coords: { lat: 13.0338, lng: 80.2690 } },
  { lot_id: 9, name: 'Gateway Parking', location: 'Luz Church Road, Mylapore', total_slots: 8, predicted_free_slots: 5, hourly_rate: 30, coords: { lat: 13.0350, lng: 80.2625 } },
  { lot_id: 10, name: 'Transit Parking', location: 'Marina Beach', total_slots: 6, predicted_free_slots: 0, hourly_rate: 20, coords: { lat: 13.0499, lng: 80.2785 } },
  { lot_id: 11, name: 'ParkConnect', location: 'Kamarajar Salai, Marina Beach', total_slots: 6, predicted_free_slots: 5, hourly_rate: 30, coords: { lat: 13.0499, lng: 80.2785 } },
  { lot_id: 12, name: 'UrbanPark', location: 'South Beach Road, Marina Beach', total_slots: 6, predicted_free_slots: 2, hourly_rate: 25, coords: { lat: 13.0435, lng: 80.2790 } },
  { lot_id: 13, name: 'ParkPoint', location: 'Panagal Park, T. Nagar', total_slots: 6, predicted_free_slots: 4, hourly_rate: 25, coords: { lat: 13.0418, lng: 80.2341 } },
];

export function ParkAIProvider({ children }) {
  // Current search destination
  const [destination, setDestination] = useState('Marina Beach');
  const [source, setSource] = useState('My Current Location');

  // Search parameters (synced from home/discovery search forms)
  const [searchVehicleType, setSearchVehicleType] = useState('Car');
  const [searchPreference, setSearchPreference] = useState('Nearest + Affordable');
  const [searchArrivalTime, setSearchArrivalTime] = useState('6:30 PM');
  
  // Dynamic recommendations for the destination
  const [searchResults, setSearchResults] = useState(null);
  const [isLoadingSearch, setIsLoadingSearch] = useState(false);
  const [searchError, setSearchError] = useState(null);
  const searchRequestId = useRef(0);
  const lastSearchedDestination = useRef('');

  // Selected parking lot (Default to Marina Parking Zone A or first available)
  const [selectedLot, setSelectedLot] = useState({
    id: 11,
    name: 'Marina Parking Zone A',
    rating: 4.8,
    reviewsCount: 142,
    location: 'Kamarajar Salai, Marina Beach',
    openStatus: 'Open now',
    hours: '6:00 AM – 11:00 PM',
    distance: '350 m',
    distanceKm: 0.35,
    walkTime: '4 min',
    driveTime: '10 min',
    hourlyRate: 30,
    totalSlots: 6,
    availableSlots: 5,
    occupiedSlots: 1,
    availabilityStatus: 'High availability',
    isAiPick: true,
    isFull: false,
    badge: 'AI Recommended',
    features: ['24/7 CCTV', 'Security Guard', 'EV Charging', 'Covered Parking', 'Easy Entry/Exit'],
    image: 'https://images.unsplash.com/photo-1506521781263-d8422e82f27a?auto=format&fit=crop&w=1200&q=80',
  });

  // Selected slot state
  const [selectedSlot, setSelectedSlot] = useState({
    id: 42,
    slot_number: 'P2',
    status: 'free',
  });
  const [vehicleType, setVehicleType] = useState('Sedan / SUV');

  // Booking details
  const [bookingDate, setBookingDate] = useState(() => getBookingDateOptions()[0].value);
  const [arrivalTime, setArrivalTime] = useState('3:00 PM');
  const [durationHours, setDurationHours] = useState(2);

  // Active bookings list
  const [bookings, setBookings] = useState([
    {
      id: 'PK-20481',
      lotId: 11,
      lotName: 'Marina Parking Zone A',
      location: 'Kamarajar Salai, Marina Beach',
      date: '19 Nov 2026',
      timeWindow: '3:00 PM – 5:00 PM',
      slot: 'P2',
      vehicle: 'Hyundai Creta (TN 09 BX 4821)',
      amount: 65,
      status: 'Confirmed',
      walkingDistance: '350 m',
      walkingTime: '4 min',
      destination: 'Marina Beach',
    },
    {
      id: 'PK-19842',
      lotId: 1,
      lotName: 'Demo Lot (Chennai Central)',
      location: 'Chennai Central Station Hub',
      date: '16 Nov 2026',
      timeWindow: '10:00 AM – 12:00 PM',
      slot: 'A1',
      vehicle: 'Hyundai Creta (TN 09 BX 4821)',
      amount: 45,
      status: 'Completed',
      walkingDistance: '100 m',
      walkingTime: '2 min',
      destination: 'Chennai Central',
    }
  ]);

  const [activeBooking, setActiveBooking] = useState(bookings[0]);

  // ─── Fallback data used when backend is unavailable ─────────────────────────
  const buildFallbackData = (destQuery) => {
    const q = (destQuery || '').toLowerCase();
    const isMarina = q.includes('marina') || q.includes('beach road');
    const isTemple = ['kapaleeshwar', 'kapaleeswar', 'kapalleshwar', 'kapaleshwar', 'mylapore temple']
      .some((name) => q.includes(name));

    if (isMarina) {
      return {
        destination: destQuery,
        is_destination_parking_full: true,
        nearest_lot_name: 'Transit Parking',
        recommended_lot_id: 11,
        recommended_walk_distance_meters: 756,
        recommended_walk_time_minutes: 9,
        recommended_drive_time_minutes: 10,
        demo_scenario_active: 'marina_beach',
        all_nearby_full: false,
        ai_reasoning: 'Destination parking is full. Demo fallback recommends nearby ParkConnect with 5 sample slots and a 350 m walk to Marina Beach.',
        recommendations: [
          { lot_id: 10, name: 'Transit Parking', location: 'Kamarajar Salai, Marina Beach', distance_km: 0.1, travel_time_minutes: 5, predicted_free_slots: 0, total_slots: 20, is_full: true, hourly_rate: 20, badge: 'At Destination', walking_distance_meters: 100, walking_time_minutes: 1, verification_status: 'simulated_demo', verification_label: 'Demo fallback — full', is_demo_scenario: true, closest_lot: true, coords: { lat: 13.0500, lng: 80.2824 } },
          { lot_id: 11, name: 'ParkConnect', location: 'Kamarajar Salai, Marina Beach', distance_km: 0.35, travel_time_minutes: 7, predicted_free_slots: 5, total_slots: 6, is_full: false, hourly_rate: 30, badge: 'AI Recommended Alternative', walking_distance_meters: 350, walking_time_minutes: 4, verification_status: 'simulated_demo', verification_label: 'Demo fallback availability (backend offline)', is_demo_scenario: true, coords: { lat: 13.0475, lng: 80.2800 } },
          { lot_id: 12, name: 'UrbanPark', location: 'South Beach Road, Marina Beach', distance_km: 0.8, travel_time_minutes: 9, predicted_free_slots: 2, total_slots: 6, is_full: false, hourly_rate: 25, badge: 'Budget Choice', walking_distance_meters: 800, walking_time_minutes: 10, verification_status: 'simulated_demo', verification_label: 'Demo fallback availability (backend offline)', is_demo_scenario: true, coords: { lat: 13.0435, lng: 80.2790 } },
          { lot_id: 8, name: 'SmartPark Zone', location: 'North Mada Street, Kapaleeshwarar Temple', distance_km: 2.2, travel_time_minutes: 12, predicted_free_slots: 0, total_slots: 15, is_full: true, hourly_rate: 15, badge: 'Kapaleeshwarar Temple — Full', walking_distance_meters: 2300, walking_time_minutes: 29, verification_status: 'simulated_demo', verification_label: 'Demo fallback — full', is_demo_scenario: true, coords: { lat: 13.0339, lng: 80.2694 } },
        ],
        closest_lot_id: 10,
        destination_coords: { lat: 13.0500, lng: 80.2824 },
        source_coords: { lat: 13.0620, lng: 80.2690 },
      };
    }
    if (isTemple) {
      return {
        destination: destQuery,
        is_destination_parking_full: true,
        nearest_lot_name: 'SmartPark Zone',
        recommended_lot_id: 9,
        recommended_walk_distance_meters: 600,
        recommended_walk_time_minutes: 7,
        recommended_drive_time_minutes: 8,
        demo_scenario_active: 'kapaleeshwarar_temple',
        all_nearby_full: false,
        ai_reasoning: 'Temple parking is full. Demo fallback recommends nearby Gateway Parking with 5 sample slots and a 600 m walk to Kapaleeshwarar Temple.',
        recommendations: [
          { lot_id: 8, name: 'SmartPark Zone', location: 'Mylapore Temple St', distance_km: 0.08, travel_time_minutes: 4, predicted_free_slots: 0, total_slots: 15, is_full: true, hourly_rate: 15, badge: 'At Destination', walking_distance_meters: 80, walking_time_minutes: 1, verification_status: 'simulated_demo', verification_label: 'Demo fallback — full', is_demo_scenario: true, closest_lot: true, coords: { lat: 13.0339, lng: 80.2694 } },
          { lot_id: 9, name: 'Gateway Parking', location: 'Luz Church Road, Mylapore', distance_km: 0.5, travel_time_minutes: 8, predicted_free_slots: 5, total_slots: 50, is_full: false, hourly_rate: 30, badge: 'AI Recommended Alternative', walking_distance_meters: 600, walking_time_minutes: 7, verification_status: 'simulated_demo', verification_label: 'Demo fallback availability (backend offline)', is_demo_scenario: true, coords: { lat: 13.0360, lng: 80.2720 } },
          { lot_id: 13, name: 'CityLink Parking', location: 'Alwarpet, Chennai', distance_km: 1.2, travel_time_minutes: 15, predicted_free_slots: 18, total_slots: 60, is_full: false, hourly_rate: 20, badge: 'Budget Choice', walking_distance_meters: 1200, walking_time_minutes: 14, verification_status: 'simulated_demo', verification_label: 'Demo fallback availability (backend offline)', is_demo_scenario: true, coords: { lat: 13.0360, lng: 80.2650 } },
          { lot_id: 10, name: 'Transit Parking', location: 'Marina Beach', distance_km: 2.2, travel_time_minutes: 12, predicted_free_slots: 0, total_slots: 20, is_full: true, hourly_rate: 20, badge: 'Marina Beach — Full', walking_distance_meters: 2300, walking_time_minutes: 29, verification_status: 'simulated_demo', verification_label: 'Demo fallback — full', is_demo_scenario: true, coords: { lat: 13.0500, lng: 80.2824 } },
        ],
        closest_lot_id: 8,
        destination_coords: { lat: 13.0339, lng: 80.2694 },
        source_coords: { lat: 13.0450, lng: 80.2560 },
      };
    }
    // Generic fallback for any other destination
    const destinationCoords = getFallbackDestinationCoords(destQuery);
    const nearestLots = FALLBACK_PARKING_LOTS
      .map((lot) => {
        const distanceKm = distanceBetweenCoords(destinationCoords, lot.coords);
        const walkingDistance = Math.max(80, Math.round(distanceKm * 1050));
        return {
          ...lot,
          distance_km: Number(distanceKm.toFixed(2)),
          travel_time_minutes: Math.max(3, Math.round(distanceKm * 2.4) + 3),
          is_full: lot.predicted_free_slots === 0,
          badge: lot.predicted_free_slots === 0 ? 'Full' : 'Nearby Facility',
          walking_distance_meters: walkingDistance,
          walking_time_minutes: Math.max(1, Math.round(walkingDistance / 80)),
          verification_status: 'simulated_demo',
          verification_label: 'Demo fallback availability (backend offline)',
          is_demo_scenario: true,
        };
      })
      .sort((a, b) => a.distance_km - b.distance_km);
    const closestLot = nearestLots[0];
    const recommendedLot = nearestLots.find((lot) => !lot.is_full);
    const recommendations = nearestLots.slice(0, 6);
    if (recommendedLot && !recommendations.some((lot) => lot.lot_id === recommendedLot.lot_id)) {
      recommendations.push(recommendedLot);
    }
    if (recommendedLot) {
      recommendedLot.badge = closestLot.is_full ? 'AI Recommended Alternative' : 'Top AI Pick';
    }

    return {
      destination: destQuery,
      is_destination_parking_full: closestLot.is_full,
      nearest_lot_name: closestLot.name,
      recommended_lot_id: recommendedLot?.lot_id || null,
      recommended_walk_distance_meters: recommendedLot?.walking_distance_meters || 0,
      recommended_walk_time_minutes: recommendedLot?.walking_time_minutes || 0,
      recommended_drive_time_minutes: recommendedLot?.travel_time_minutes || 0,
      demo_scenario_active: null,
      all_nearby_full: false,
      ai_reasoning: recommendedLot
        ? `${closestLot.is_full ? `${closestLot.name} is full. Demo AI recommends` : 'Demo fallback recommends'} ${recommendedLot.name} with ${recommendedLot.predicted_free_slots} sample slots and a ${recommendedLot.walking_distance_meters} m walk. Live availability is unavailable while the backend is offline.`
        : 'No sample parking slots are available nearby while the backend is offline.',
      recommendations,
      closest_lot_id: closestLot.lot_id,
      destination_coords: destinationCoords,
      source_coords: { lat: destinationCoords.lat + 0.01, lng: destinationCoords.lng - 0.01 },
    };
  };
  // ────────────────────────────────────────────────────────────────────────────

  // Execute dynamic backend search whenever destination changes
  const searchDestination = async (destQuery = destination, opts = {}) => {
    if (!destQuery || !destQuery.trim()) return;
    const normalizedDestination = destQuery.trim().toLowerCase();
    lastSearchedDestination.current = normalizedDestination;
    const requestId = ++searchRequestId.current;
    setIsLoadingSearch(true);
    setSearchError(null);

    try {
      const data = await predictionApi.planTrip({
        source: source || 'My Current Location',
        destination: destQuery.trim(),
        travel_time_minutes: 20,
        duration_hours: durationHours,
        vehicle_type: opts.vehicle_type || searchVehicleType || 'Car',
        preference: opts.preference || searchPreference || 'Nearest + Affordable',
        arrival_time: opts.arrival_time || searchArrivalTime || null,
        search_radius_km: 2.0,
      });

      if (requestId !== searchRequestId.current) return;
      const resolved = data;

      setSearchResults(resolved);
      if (!resolved.recommendations?.length) {
        setSearchError('No parking facilities with slot data were found near this destination.');
      }
      const data2 = resolved;

      // Auto-select the top recommended lot (prefer AI-recommended alternative or best available)
      if (data2.recommendations && data2.recommendations.length > 0) {
        const isAvailable = (lot) => !lot.is_full && Number(lot.predicted_free_slots) > 0;
        const top = (
          data2.recommended_lot_id
            && data2.recommendations.find((lot) => lot.lot_id === data2.recommended_lot_id && isAvailable(lot))
        ) || data2.recommendations.find(isAvailable);
        
        if (top && !opts.preserveSelection) {
          setSelectedLot({
            id: top.lot_id,
            name: top.name,
            rating: 4.8,
            reviewsCount: 120,
            location: top.location,
            openStatus: 'Open now',
            hours: '6:00 AM – 11:00 PM',
            distance: `${data2.recommended_walk_distance_meters || top.walking_distance_meters || Math.round(top.distance_km * 1000)} m`,
            distanceKm: top.distance_km,
            walkTime: `${data2.recommended_walk_time_minutes || top.walking_time_minutes || Math.max(1, Math.round(top.distance_km * 12))} min`,
            driveTime: `${data2.recommended_drive_time_minutes || top.travel_time_minutes || 10} min`,
            hourlyRate: top.hourly_rate || 30,
            totalSlots: top.total_slots || 6,
            availableSlots: top.predicted_free_slots,
            occupiedSlots: (top.total_slots || 6) - (top.predicted_free_slots || 0),
            availabilityStatus: top.status_label || (top.is_full ? 'Full' : 'Available'),
            isAiPick: top.badge?.includes('AI') || top.badge?.includes('Top') || top.lot_id === data2.recommended_lot_id,
            isFull: top.is_full,
            badge: top.badge || 'Nearby Facility',
            features: ['24/7 CCTV', 'Security Guard', 'EV Charging', 'Covered Parking', 'Easy Entry/Exit'],
            image: 'https://images.unsplash.com/photo-1506521781263-d8422e82f27a?auto=format&fit=crop&w=1200&q=80',
            coords: top.coords,
            isDestinationFull: Boolean(data2.is_destination_parking_full),
            nearestLotName: data2.nearest_lot_name,
            aiReasoning: data2.ai_reasoning,
            walkDistanceMeters: data2.recommended_walk_distance_meters || top.walking_distance_meters || Math.round(top.distance_km * 1000),
            walkTimeMinutes: data2.recommended_walk_time_minutes || top.walking_time_minutes || Math.max(1, Math.round(top.distance_km * 12)),
            driveTimeMinutes: data2.recommended_drive_time_minutes || top.travel_time_minutes || 10,
          });
        }
      }
      return resolved;
    } catch (err) {
      if (requestId !== searchRequestId.current) return;
      console.error('Error planning trip:', err);
      // Backend unavailable — load fallback demo data so UI is always populated
      const fallback = buildFallbackData(destQuery.trim());
      setSearchResults({ ...fallback, _usingFallback: true });
      setSearchError('Backend offline — showing demo data');
      // Auto-select top from fallback
      const isAvailable = (lot) => !lot.is_full && Number(lot.predicted_free_slots) > 0;
      const top = (
        fallback.recommended_lot_id
          && fallback.recommendations.find((lot) => lot.lot_id === fallback.recommended_lot_id && isAvailable(lot))
      ) || fallback.recommendations.find(isAvailable);
      if (top && !opts.preserveSelection) {
        setSelectedLot({
          id: top.lot_id,
          name: top.name,
          rating: 4.8,
          reviewsCount: 120,
          location: top.location,
          openStatus: 'Open now',
          hours: '6:00 AM – 11:00 PM',
          distance: `${fallback.recommended_walk_distance_meters || top.walking_distance_meters} m`,
          distanceKm: top.distance_km,
          walkTime: `${fallback.recommended_walk_time_minutes || top.walking_time_minutes} min`,
          driveTime: `${fallback.recommended_drive_time_minutes || top.travel_time_minutes} min`,
          hourlyRate: top.hourly_rate || 30,
          totalSlots: top.total_slots || 50,
          availableSlots: top.predicted_free_slots,
          occupiedSlots: (top.total_slots || 50) - top.predicted_free_slots,
          availabilityStatus: top.is_full ? 'Full' : 'Available',
          isAiPick: true,
          isFull: top.is_full,
          badge: top.badge || 'AI Pick',
          features: ['24/7 CCTV', 'Security Guard', 'EV Charging', 'Covered Parking'],
          image: 'https://images.unsplash.com/photo-1506521781263-d8422e82f27a?auto=format&fit=crop&w=1200&q=80',
          coords: top.coords,
          isDestinationFull: Boolean(fallback.is_destination_parking_full),
          nearestLotName: fallback.nearest_lot_name,
          aiReasoning: fallback.ai_reasoning,
          walkDistanceMeters: fallback.recommended_walk_distance_meters,
          walkTimeMinutes: fallback.recommended_walk_time_minutes,
          driveTimeMinutes: fallback.recommended_drive_time_minutes,
        });
      }
      return fallback;
    } finally {
      if (requestId === searchRequestId.current) {
        setIsLoadingSearch(false);
      }
    }
  };

  useEffect(() => {
    if (destination?.trim() && lastSearchedDestination.current !== destination.trim().toLowerCase()) {
      searchDestination(destination);
    }
  }, [destination]);

  // Add new booking with real backend sync
  const createBooking = async (newBooking = {}) => {
    const slotId = newBooking.slotId || (typeof selectedSlot === 'object' ? selectedSlot.id : null);
    if (!slotId) {
      throw new Error('A valid parking slot is required before making a reservation.');
    }

    let backendBooking = newBooking.backendBooking;
    if (!backendBooking) {
      const now = new Date();
      const start = new Date(now.getTime() + 60 * 1000);
      const end = new Date(start.getTime() + (durationHours || 2) * 3600 * 1000);
      backendBooking = await bookingApi.createBooking({
        slot_id: Number(slotId),
        start_time: start.toISOString(),
        end_time: end.toISOString(),
        whatsapp_phone: newBooking.whatsapp_phone || null,
        whatsapp_consent: Boolean(newBooking.whatsapp_consent),
      });
    }

    const created = {
      id: `PK-${backendBooking.id}`,
      backendId: backendBooking.id,
      whatsappStatus: backendBooking.whatsapp_status || 'not_sent',
      parkingPassUrl: backendBooking.parking_pass_url || null,
      lotId: selectedLot.id,
      lotName: selectedLot.name,
      location: selectedLot.location,
      date: bookingDate,
      timeWindow: `${arrivalTime} – 5:00 PM`,
      slot: typeof selectedSlot === 'string' ? selectedSlot : selectedSlot.slot_number || 'P2',
      vehicle: 'Hyundai Creta (TN 09 BX 4821)',
      amount: selectedLot.hourlyRate * durationHours + 5,
      status: 'Confirmed',
      walkingDistance: selectedLot.distance,
      walkingTime: selectedLot.walkTime,
      destination: destination,
      ...newBooking,
    };
    setBookings((prev) => [created, ...prev]);
    setActiveBooking(created);
    return created;
  };

  const cancelBooking = async (bookingId) => {
    const booking = bookings.find((item) => item.id === bookingId);
    if (!booking) {
      throw new Error('Booking not found. Refresh your bookings and try again.');
    }

    if (booking.backendId) {
      await bookingApi.cancelBooking(booking.backendId);
    }

    const cancelledBooking = { ...booking, status: 'cancelled' };
    setBookings((items) => items.map((item) => item.id === bookingId ? cancelledBooking : item));
    setActiveBooking((current) => current?.id === bookingId ? cancelledBooking : current);
    return cancelledBooking;
  };

  return (
    <ParkAIContext.Provider
      value={{
        destination,
        setDestination,
        source,
        setSource,
        searchResults,
        isLoadingSearch,
        searchError,
        searchDestination,
        selectedLot,
        setSelectedLot,
        selectedSlot,
        setSelectedSlot,
        vehicleType,
        setVehicleType,
        bookingDate,
        setBookingDate,
        arrivalTime,
        setArrivalTime,
        durationHours,
        setDurationHours,
        bookings,
        activeBooking,
        setActiveBooking,
        createBooking,
        cancelBooking,
        // Search form parameters
        searchVehicleType,
        setSearchVehicleType,
        searchPreference,
        setSearchPreference,
        searchArrivalTime,
        setSearchArrivalTime,
      }}
    >
      {children}
    </ParkAIContext.Provider>
  );
}

export function useParkAI() {
  const context = useContext(ParkAIContext);
  if (!context) {
    throw new Error('useParkAI must be used within a ParkAIProvider');
  }
  return context;
}
