import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  Navigation, 
  Car, 
  Footprints, 
  ArrowLeft, 
  ShieldCheck, 
} from 'lucide-react';
import { useParkAI } from './ParkAIContext';
import { ParkAILightMap } from './ParkAILightMap';

export function ParkAINavigation() {
  const {
    activeBooking,
    selectedLot,
    setSelectedLot,
    selectedSlot,
    destination,
    searchResults,
    searchDestination,
  } = useParkAI();
  const [navigatingState, setNavigatingState] = useState('idle');
  const [availabilityAlert, setAvailabilityAlert] = useState(null);
  const [navigationError, setNavigationError] = useState('');
  const availabilityAlertRef = useRef(null);
  const dismissedAlertKeyRef = useRef('');
  const searchDestinationRef = useRef(searchDestination);
  const isCheckingAvailabilityRef = useRef(false);
  const lastAvailabilityCheckRef = useRef(0);

  useEffect(() => {
    searchDestinationRef.current = searchDestination;
  }, [searchDestination]);

  const isLivePlan = Boolean(searchResults && !searchResults._usingFallback);
  const selectedRecommendation = isLivePlan
    ? searchResults.recommendations?.find(
      (lot) => lot.lot_id === (selectedLot?.id || activeBooking?.lotId)
    )
    : null;
  const hasConfirmedReservation = Boolean(activeBooking?.backendId);
  const slotNumber = hasConfirmedReservation
    ? activeBooking.slot
    : typeof selectedSlot === 'string' ? selectedSlot : selectedSlot?.slot_number;
  const lotName = hasConfirmedReservation
    ? activeBooking.lotName
    : selectedRecommendation?.name || 'Parking facility';
  const currentDestination = destination || 'your destination';
  const isDestFull = isLivePlan && Boolean(searchResults.is_destination_parking_full);
  const walkDist = selectedRecommendation?.walking_distance_meters;
  const walkTime = selectedRecommendation?.walking_time_minutes;
  const driveTime = selectedRecommendation?.travel_time_minutes;

  useEffect(() => {
    if (navigatingState !== 'active' || !destination || !selectedLot?.id) return undefined;

    const checkAvailability = async () => {
      const now = Date.now();
      if (isCheckingAvailabilityRef.current || now - lastAvailabilityCheckRef.current < 60000) return;
      isCheckingAvailabilityRef.current = true;
      lastAvailabilityCheckRef.current = now;
      try {
        const latest = await searchDestinationRef.current(destination, { preserveSelection: true });
        if (!latest || latest._usingFallback) {
          availabilityAlertRef.current = null;
          setAvailabilityAlert(null);
          return;
        }

        const currentLot = latest.recommendations?.find((lot) => lot.lot_id === selectedLot.id);
        if (!currentLot) {
          availabilityAlertRef.current = null;
          setAvailabilityAlert(null);
          return;
        }
        if (!currentLot.is_full && Number(currentLot.predicted_free_slots) > 0) {
          availabilityAlertRef.current = null;
          dismissedAlertKeyRef.current = '';
          setAvailabilityAlert(null);
          return;
        }

        const alternative = latest.recommendations?.find(
          (lot) => lot.lot_id !== currentLot.lot_id
            && !lot.is_full
            && Number(lot.predicted_free_slots) > 0
            && !lot.is_demo_scenario
            && lot.verification_status !== 'simulated_demo'
        );
        if (!alternative) {
          availabilityAlertRef.current = null;
          setAvailabilityAlert(null);
          return;
        }

        const alertKey = `${currentLot.lot_id}:${alternative.lot_id}`;
        if (dismissedAlertKeyRef.current === alertKey) return;
        const previous = availabilityAlertRef.current;
        const isNewAlert = previous?.lot.lot_id !== currentLot.lot_id
          || previous?.alternative.lot_id !== alternative.lot_id;
        const alert = { lot: currentLot, alternative };
        availabilityAlertRef.current = alert;
        setAvailabilityAlert(alert);
        if (isNewAlert && typeof window.SpeechSynthesisUtterance !== 'undefined' && window.speechSynthesis) {
          window.speechSynthesis.cancel();
          const utterance = new window.SpeechSynthesisUtterance(
            `${currentLot.name} is now predicted full. ${alternative.name} has ${alternative.predicted_free_slots} predicted spaces. You can switch from the map page.`
          );
          utterance.lang = 'en-IN';
          window.speechSynthesis.speak(utterance);
        }
      } finally {
        isCheckingAvailabilityRef.current = false;
      }
    };

    const timer = window.setInterval(checkAvailability, 60000);
    return () => window.clearInterval(timer);
  }, [destination, navigatingState, selectedLot?.id]);

  const handleSwitchAlternative = () => {
    const lot = availabilityAlert?.alternative;
    if (!lot) return;
    setSelectedLot((current) => ({
      ...current,
      id: lot.lot_id,
      name: lot.name,
      location: lot.location,
      distance: `${lot.walking_distance_meters} m`,
      distanceKm: lot.distance_km,
      walkTime: `${lot.walking_time_minutes} min`,
      driveTime: `${lot.travel_time_minutes} min`,
      hourlyRate: lot.hourly_rate,
      totalSlots: lot.total_slots,
      availableSlots: lot.predicted_free_slots,
      occupiedSlots: lot.total_slots - lot.predicted_free_slots,
      availabilityStatus: lot.status_label,
      isFull: lot.is_full,
      coords: lot.coords,
    }));
    availabilityAlertRef.current = null;
    dismissedAlertKeyRef.current = '';
    setAvailabilityAlert(null);
    setNavigatingState('idle');
  };

  const handleStartNav = () => {
    if (navigatingState === 'active') return;

    if (!selectedRecommendation && !hasConfirmedReservation) return;
    setNavigationError('');
    const lotCoordinates = selectedRecommendation?.coords;
    const lotNameAndLocation = `${lotName}${selectedLot?.location ? `, ${selectedLot.location}` : ''}`;
    const destinationParam = lotCoordinates
      ? `${lotCoordinates.lat},${lotCoordinates.lng}`
      : lotNameAndLocation;
    const mapsUrl =
      `https://www.google.com/maps/dir/?api=1` +
      `&origin=${encodeURIComponent('My Location')}` +
      `&destination=${encodeURIComponent(destinationParam)}` +
      `&travelmode=driving`;

    const mapWindow = window.open(mapsUrl, '_blank', 'noopener,noreferrer');
    if (!mapWindow) {
      setNavigationError('Allow pop-ups to open route guidance in Google Maps.');
      return;
    }
    setNavigatingState('active');
  };

  const handleKeepCurrentChoice = () => {
    if (availabilityAlertRef.current) {
      dismissedAlertKeyRef.current = `${availabilityAlertRef.current.lot.lot_id}:${availabilityAlertRef.current.alternative.lot_id}`;
    }
    availabilityAlertRef.current = null;
    setAvailabilityAlert(null);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Top Breadcrumb Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <Link
          to="/confirmation"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white text-slate-700 hover:text-blue-600 font-medium text-xs shadow-sm border border-slate-100 transition self-start"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Parking Pass</span>
        </Link>

        {/* Route step indicator */}
        <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-2xl shadow-sm border border-slate-100 text-xs font-bold text-slate-700 flex-wrap">
          <span className="text-slate-400">Current Location</span>
          <span className="text-blue-500">➔</span>
          <span className="text-blue-600 flex items-center gap-1 bg-blue-50 px-2 py-0.5 rounded-lg border border-blue-200">
            <Car className="w-3.5 h-3.5" />
            {isDestFull ? `Drive to nearby alternative: ${lotName}` : `Route to: ${lotName}`}
            {Number.isFinite(driveTime) ? ` (~${driveTime} min)` : ''}
          </span>
          {isDestFull && Number.isFinite(walkDist) && (
            <>
              <span className="text-emerald-500">➔</span>
              <span className="text-emerald-700 flex items-center gap-1 bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-200">
                <Footprints className="w-3.5 h-3.5 text-emerald-600" />
                Walk {walkDist} m to {currentDestination}{Number.isFinite(walkTime) ? ` (~${walkTime} min)` : ''}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Main Map Container */}
      <div className="relative">
        <ParkAILightMap
          destination={destination}
          searchResults={searchResults}
          selectedLot={selectedLot}
          onSelectLot={() => {}}
          onNavigate={handleStartNav}
        />

        {!isLivePlan && (
          <div className="absolute left-4 right-4 top-4 z-30 rounded-2xl border border-amber-200 bg-amber-50/95 px-4 py-3 text-xs font-medium text-amber-900 shadow-sm">
            Live parking and route estimates are unavailable. The map may show demo data.
          </div>
        )}

        {availabilityAlert && (
          <div role="status" className="absolute left-4 right-4 top-4 z-30 rounded-2xl border border-amber-200 bg-white p-4 text-sm text-slate-800 shadow-xl">
            <p className="font-bold text-amber-900">
              {availabilityAlert.lot.name} is now predicted full.
            </p>
            <p className="mt-1 text-xs text-slate-600">
              {availabilityAlert.alternative.name} has {availabilityAlert.alternative.predicted_free_slots} predicted spaces
              {Number.isFinite(availabilityAlert.alternative.walking_distance_meters)
                ? ` and is ${availabilityAlert.alternative.walking_distance_meters} m from your destination`
                : ''}.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={handleSwitchAlternative} className="rounded-xl bg-blue-600 px-3 py-2 text-xs font-bold text-white hover:bg-blue-700">
                Switch to {availabilityAlert.alternative.name}
              </button>
              <button type="button" onClick={handleKeepCurrentChoice} className="rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200">
                Keep current choice
              </button>
            </div>
          </div>
        )}

        {navigationError && (
          <p role="alert" className={`absolute left-4 right-4 ${isLivePlan ? 'top-4' : 'top-20'} z-30 rounded-2xl border border-rose-200 bg-white px-4 py-3 text-xs font-medium text-rose-800 shadow-xl`}>
            {navigationError}
          </p>
        )}

        {navigatingState === 'active' && (
          <div className="absolute left-4 right-4 top-20 z-30 flex items-center gap-3 rounded-2xl bg-blue-600 px-5 py-3 text-white shadow-xl">
            <Navigation className="h-5 w-5" />
            <p className="text-sm font-semibold">Google Maps opened. Follow its route guidance for current directions.</p>
          </div>
        )}

        {/* 9. BOTTOM FLOATING NAVIGATION CARD */}
        <div className="mt-4 bg-white rounded-[2.5rem] p-6 sm:p-7 shadow-[0_15px_40px_rgba(0,0,0,0.06)] border border-slate-100">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            {/* Left: Status & Reassurance */}
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold mb-1 border border-emerald-200">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>{hasConfirmedReservation ? 'Confirmed reservation' : 'Parking route overview'}</span>
              </div>
              <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                {Number.isFinite(driveTime) ? `Estimated drive: ${driveTime} min` : 'Route estimate unavailable'}
              </h2>
              <p className="text-sm font-semibold text-blue-600">
                {hasConfirmedReservation && slotNumber
                  ? `Your slot ${slotNumber} is reserved at ${lotName}.`
                  : `Parking facility: ${lotName}.`}
              </p>
            </div>

            {/* Middle: Metrics */}
            <div className="grid grid-cols-3 gap-3 text-center shrink-0">
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Est. Drive
                </span>
                <span className="text-sm sm:text-base font-extrabold text-slate-900 mt-0.5 block">
                  {Number.isFinite(driveTime) ? `${driveTime} min` : 'Unavailable'}
                </span>
              </div>

              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Predicted free
                </span>
                <span className="text-sm sm:text-base font-extrabold text-blue-600 mt-0.5 block">
                  {selectedRecommendation ? `${selectedRecommendation.predicted_free_slots} free` : 'Unavailable'}
                </span>
              </div>

              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Walk to Destination
                </span>
                <span className="text-sm sm:text-base font-extrabold text-emerald-600 mt-0.5 block">
                  {Number.isFinite(walkDist)
                    ? `${walkDist} m${Number.isFinite(walkTime) ? ` (${walkTime} min)` : ''}`
                    : 'Unavailable'}
                </span>
              </div>
            </div>

            {/* Right: CTA Button */}
            <div className="shrink-0 flex items-center gap-2">
              <button
                onClick={handleStartNav}
                disabled={!selectedRecommendation && !hasConfirmedReservation}
                className="w-full md:w-auto px-8 py-4 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-lg shadow-blue-500/25 transition duration-150 flex items-center justify-center gap-2"
              >
                <Navigation className="w-4 h-4" />
                <span>{navigatingState === 'active' ? 'Opened in Google Maps' : 'Start Navigation'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
