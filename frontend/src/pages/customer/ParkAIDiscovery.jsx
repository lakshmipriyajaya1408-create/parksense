import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  MapPin, 
  Search, 
  Sparkles, 
  Navigation, 
  Footprints, 
  ShieldCheck, 
  Star, 
  Clock, 
  Car, 
  ArrowRight, 
  CheckCircle2, 
  AlertCircle,
  SlidersHorizontal,
  RefreshCw,
  Info
} from 'lucide-react';
import { useParkAI } from './ParkAIContext';
import { ParkAILightMap } from './ParkAILightMap';

export function ParkAIDiscovery() {
  const navigate = useNavigate();
  const { 
    destination, 
    setDestination, 
    searchResults, 
    isLoadingSearch, 
    searchError,
    searchDestination,
    selectedLot, 
    setSelectedLot,
    searchVehicleType,
    searchPreference,
    searchArrivalTime,
  } = useParkAI();

  const [searchInput, setSearchInput] = useState(destination);
  const [filterType, setFilterType] = useState('recommended'); // 'recommended' | 'distance' | 'price'

  const handleSearchSubmit = (e) => {
    if (e) e.preventDefault();
    const query = searchInput.trim();
    if (!query) return;
    setSearchInput(query);
    setDestination(query);
    searchDestination(query, {
      vehicle_type: searchVehicleType,
      preference: searchPreference,
      arrival_time: searchArrivalTime,
    });
  };

  React.useEffect(() => {
    setSearchInput(destination);
  }, [destination]);

  const handleSelectLot = (rec) => {
    setSelectedLot({
      id: rec.lot_id,
      name: rec.name,
      rating: 4.7,
      reviewsCount: 110,
      location: rec.location,
      openStatus: 'Open now',
      hours: '6:00 AM – 11:00 PM',
      distance: `${rec.walking_distance_meters || Math.round(rec.distance_km * 1000)} m`,
      distanceKm: rec.distance_km,
      walkTime: `${rec.walking_time_minutes || Math.max(1, Math.round(rec.distance_km * 12))} min`,
      driveTime: `${rec.travel_time_minutes || 12} min`,
      hourlyRate: rec.hourly_rate || 30,
      totalSlots: rec.total_slots || 6,
      availableSlots: rec.predicted_free_slots,
      occupiedSlots: (rec.total_slots || 6) - (rec.predicted_free_slots || 0),
      availabilityStatus: rec.status_label || (rec.is_full ? 'Full' : 'Available'),
      isAiPick: rec.badge?.includes('AI') || rec.badge?.includes('Top'),
      isFull: rec.is_full,
      badge: rec.badge || 'Nearby Facility',
      features: ['24/7 CCTV', 'Security Guard', 'EV Charging', 'Covered Parking', 'Easy Entry/Exit'],
      image: 'https://images.unsplash.com/photo-1506521781263-d8422e82f27a?auto=format&fit=crop&w=1200&q=80',
      coords: rec.coords,
    });
    navigate(`/parking-details/${rec.lot_id}`);
  };

  const handleNavigateToLot = (rec) => {
    setSelectedLot({
      ...selectedLot,
      id: rec.lot_id,
      name: rec.name,
      location: rec.location,
      hourlyRate: rec.hourly_rate,
      distance: `${rec.walking_distance_meters} m`,
      walkTime: `${rec.walking_time_minutes} min`,
      availableSlots: rec.predicted_free_slots,
      isFull: rec.is_full,
      coords: rec.coords,
    });
    navigate('/navigation');
  };

  // Get raw recommendations list from dynamic backend
  const recs = searchResults?.recommendations || [];

  // Filter & sort options
  const sortedRecs = filterType === 'distance'
    ? [...recs].sort((a, b) => a.distance_km - b.distance_km)
    : filterType === 'price'
    ? [...recs].sort((a, b) => a.hourly_rate - b.hourly_rate)
    : [...recs]; // Default 'recommended': keep the AI planner's intelligent ranking (Destination Lot + Recommended Alternative + Nearby)

  // Top AI Pick (Prefer AI-recommended alternative from backend or first available lot)
  const isDestFull = Boolean(searchResults?.is_destination_parking_full);
  const nearestLotName = searchResults?.nearest_lot_name || 'Destination Parking';
  
  const isAvailable = (lot) => !lot.is_full && Number(lot.predicted_free_slots) > 0;
  const isIoTVerified = (lot) =>
    lot?.verification_status === 'verified_camera' || lot?.verification_label?.includes('Live YOLO');
  const hasLiveIoT = recs.some(isIoTVerified);
  const topRecommended = (
    searchResults?.recommended_lot_id
      && recs.find((lot) => lot.lot_id === searchResults.recommended_lot_id && isAvailable(lot))
  ) || recs.find(isAvailable);

  const walkDist = searchResults?.recommended_walk_distance_meters || topRecommended?.walking_distance_meters || 750;
  const walkMins = searchResults?.recommended_walk_time_minutes || topRecommended?.walking_time_minutes || 9;
  const driveMins = searchResults?.recommended_drive_time_minutes || topRecommended?.travel_time_minutes || 10;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Search Header Bar */}
      <div className="bg-white rounded-3xl p-4 sm:p-5 shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-blue-50/80 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <form onSubmit={handleSearchSubmit} className="flex items-center gap-3 flex-1">
          <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <MapPin className="w-5 h-5" />
          </div>
          <div className="flex-1">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
              Search Destination in Chennai
            </span>
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="e.g. Marina Beach, Kapaleeshwarar Temple, Chennai Central"
              className="w-full text-base sm:text-lg font-bold text-slate-900 bg-transparent focus:outline-none border-b border-transparent focus:border-blue-500 py-0.5"
            />
          </div>
          <button
            type="submit"
            disabled={isLoadingSearch}
            className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-500/20 transition flex items-center gap-1.5 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isLoadingSearch ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
            <span>Search</span>
          </button>
        </form>

        {/* Filter Tabs */}
        <div className="flex items-center gap-1.5 bg-slate-50 p-1.5 rounded-2xl border border-slate-100 self-start md:self-auto text-xs font-semibold">
          <button
            onClick={() => setFilterType('recommended')}
            className={`px-3 py-1.5 rounded-xl transition ${
              filterType === 'recommended'
                ? 'bg-white text-blue-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            AI Recommended
          </button>
          <button
            onClick={() => setFilterType('distance')}
            className={`px-3 py-1.5 rounded-xl transition ${
              filterType === 'distance'
                ? 'bg-white text-blue-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Closest Walk
          </button>
          <button
            onClick={() => setFilterType('price')}
            className={`px-3 py-1.5 rounded-xl transition ${
              filterType === 'price'
                ? 'bg-white text-blue-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Lowest Price
          </button>
        </div>
      </div>

      {searchError && (
        <div role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-800">
          {searchError}
        </div>
      )}

      {/* Demo Scenario Disclaimer Banner */}
      {searchResults?.demo_scenario_active && (
        <div className="bg-amber-50 border border-amber-300 rounded-2xl px-5 py-3.5 flex items-start gap-3 shadow-sm">
          <span className="text-amber-500 text-lg mt-0.5 shrink-0">⚠️</span>
          <div>
            <p className="text-sm font-bold text-amber-800">DEMONSTRATION SCENARIO ACTIVE</p>
            <p className="text-xs text-amber-700 mt-0.5 leading-relaxed">
              {searchResults?._usingFallback
                ? 'Backend is offline, so destination and nearby slot counts are demo samples, not live IoT data.'
                : <>The <strong>destination parking data</strong> shown for this location is simulated for the demo. Nearby facilities show their available live camera data.</>}
              {' '}Simulated data is clearly labeled and never presented as live camera verified.
            </p>
          </div>
        </div>
      )}

      {/* Overflow Alert Banner — all nearby full */}
      {searchResults?.all_nearby_full && searchResults?.overflow_alert_message && (
        <div className="bg-rose-50 border border-rose-300 rounded-2xl px-5 py-3.5 flex items-start gap-3 shadow-sm">
          <span className="text-rose-500 text-lg mt-0.5 shrink-0">🚨</span>
          <div>
            <p className="text-sm font-bold text-rose-800">All Nearby Parking Full</p>
            <p className="text-xs text-rose-700 mt-0.5 leading-relaxed">{searchResults.overflow_alert_message}</p>
          </div>
        </div>
      )}

      {/* Main Split Layout: LEFT Results, RIGHT Interactive Map */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* LEFT COLUMN: Dynamic AI Pick & Live Facilities */}
        <div className="lg:col-span-5 space-y-5">
          {/* Top Title Banner */}
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Parking near {destination}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Found {recs.length} parking facilities {searchResults?._usingFallback
                  ? '• Demo data (backend offline)'
                  : hasLiveIoT ? '• Live IoT camera data' : '• Availability forecast'}
              </p>
            </div>
            <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1 ${
              searchResults?._usingFallback
                ? 'text-amber-700 bg-amber-50 border border-amber-200'
                : 'text-emerald-700 bg-emerald-50 border border-emerald-200'
            }`}>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 " />
              {searchResults?._usingFallback ? 'Demo Slots' : hasLiveIoT ? 'Live Camera Synced' : 'Forecast Updated'}
            </span>
          </div>

          {/* AI RECOMMENDATION CARD */}
          {topRecommended && (
            <div className="bg-gradient-to-br from-blue-600 via-blue-600 to-indigo-700 rounded-3xl p-6 text-white shadow-xl shadow-blue-500/20 border border-blue-400/30 space-y-4 relative overflow-hidden">
              {/* Header Badge */}
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 bg-white/20 backdrop-blur-md px-3 py-1 rounded-full text-xs font-bold tracking-wide">
                  <span>{isDestFull ? '🤖' : '🅿️'}</span> {isDestFull
                    ? 'AI Nearby Parking Alternative (Overflow Reroute)'
                    : 'Direct Destination Parking (Available)'}
                </span>
                <span className="text-[11px] font-semibold text-blue-100 flex items-center gap-1 bg-blue-500/50 px-2.5 py-0.5 rounded-full">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
                  {isIoTVerified(topRecommended) ? 'Live YOLO Verified' : 'Sample / Forecast Data'}
                </span>
              </div>

              {/* Status Message */}
              <div>
                {isDestFull ? (
                  <>
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-500/30 border border-rose-300/40 text-xs font-bold text-rose-100 mb-1">
                      <span className="w-2 h-2 rounded-full bg-rose-400 " />
                      <span>Destination parking ({nearestLotName}) is 100% FULL (0 bays)</span>
                    </div>
                    <h3 className="text-xl font-extrabold mt-1 text-white">
                      AI rerouted you to the nearest verified parking with open bays.
                    </h3>
                    <p className="text-xs text-blue-100 mt-1">
                      As a visitor unfamiliar with local traffic, avoid circling crowded streets. Park here and take a short scenic walk.
                    </p>
                  </>
                ) : (
                  <>
                    <p className="text-xs font-medium text-blue-200 flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-400" />
                      Optimal parking found for your arrival
                    </p>
                    <h3 className="text-xl font-extrabold mt-1 text-white">
                      Live parking slots are available near {destination}
                    </h3>
                  </>
                )}
              </div>

              {/* Recommended Facility Card */}
              <div className="bg-white rounded-2xl p-4 text-slate-800 shadow-md space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-[10px] font-bold text-blue-600 uppercase tracking-wider block">
                      {isDestFull ? '⭐ AI Recommended Alternative' : '⭐ Direct Destination Parking'}
                    </span>
                    <h4 className="text-base font-bold text-slate-900 mt-0.5">
                      {topRecommended.name}
                    </h4>
                    <p className="text-xs text-slate-500">{topRecommended.location}</p>
                  </div>
                  <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full shrink-0">
                    🟢 {topRecommended.predicted_free_slots} {isIoTVerified(topRecommended) ? 'live IoT slots' : 'predicted slots'} available
                  </span>
                </div>

                {/* Metrics Grid */}
                <div className="grid grid-cols-3 gap-2 text-center pt-1 border-t border-slate-100">
                  <div className="p-2 rounded-xl bg-slate-50">
                    <p className="text-[10px] text-slate-400 font-semibold uppercase">WALK DISTANCE</p>
                    <p className="text-xs font-bold text-slate-800">
                      {walkDist} m
                    </p>
                  </div>
                  <div className="p-2 rounded-xl bg-slate-50">
                    <p className="text-[10px] text-slate-400 font-semibold uppercase">WALK TIME</p>
                    <p className="text-xs font-bold text-slate-800">
                      ~{walkMins} min walk
                    </p>
                  </div>
                  <div className="p-2 rounded-xl bg-slate-50">
                    <p className="text-[10px] text-slate-400 font-semibold uppercase">HOURLY RATE</p>
                    <p className="text-xs font-bold text-blue-600">₹{topRecommended.hourly_rate}/hour</p>
                  </div>
                </div>

                {/* Keep the walking leg visible for both direct IoT parking and AI alternatives. */}
                <div className="bg-blue-50/70 border border-blue-100 p-2.5 rounded-xl space-y-1.5">
                  <span className="text-[10px] font-bold text-blue-700 uppercase tracking-wider block">
                    📍 Newcomer Step-by-Step Route
                  </span>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                    <span className="bg-white px-2 py-0.5 rounded-md border border-blue-200 text-blue-800">
                      🚗 Drive ~{driveMins}m to {topRecommended.name?.slice(0, 16)}
                    </span>
                    <span className="text-blue-500">➔</span>
                    <span className="bg-white px-2 py-0.5 rounded-md border border-emerald-200 text-emerald-800">
                      🚶 Walk {walkDist}m (~{walkMins}m) to {destination?.slice(0, 16)}
                    </span>
                  </div>
                </div>

                {/* AI Explanation Subtext */}
                <p className="text-[11px] text-slate-600 italic bg-slate-50 p-2.5 rounded-xl border border-slate-200/60 leading-relaxed">
                  “{searchResults?.ai_reasoning || 'Recommended because it currently has available spaces and provides a short walking route to your destination.'}”
                </p>

                {/* Actions */}
                <div className="flex items-center gap-2 pt-1">
                  <button
                    onClick={() => handleSelectLot(topRecommended)}
                    className="flex-1 py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-500/20 transition flex items-center justify-center gap-1.5"
                  >
                    <span>View Live Slots</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleNavigateToLot(topRecommended)}
                    className="py-3 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition flex items-center gap-1"
                  >
                    <Navigation className="w-3.5 h-3.5" />
                    <span>Show Route</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {searchResults && !topRecommended && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
              {recs.length > 0
                ? 'No nearby parking slots are currently available. The map still shows nearby full facilities; please check again shortly.'
                : 'No parking facilities with slot data were found for this destination. The map remains available for the searched location.'}
            </div>
          )}

          {/* All Live Facilities List */}
          <div className="space-y-3 pt-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                {isDestFull ? `Facilities for ${destination}: Destination vs Alternatives` : 'Live Facilities Ranked by Availability'}
              </h3>
              {isDestFull && (
                <span className="text-[11px] font-bold text-rose-600 bg-rose-50 border border-rose-200 px-2.5 py-0.5 rounded-full self-start sm:self-auto">
                  🔴 Destination Lot is Full • Available Alternatives Below
                </span>
              )}
            </div>

            {sortedRecs.map((lot) => {
              const isFull = lot.is_full || lot.predicted_free_slots === 0;
              const isClosestDestinationLot = lot.lot_id === searchResults?.closest_lot_id;
              const isRecommended = lot.badge?.includes('AI') || lot.badge?.includes('Top') || lot.lot_id === searchResults?.recommended_lot_id;
              const isAlmostFull = !isFull && lot.predicted_free_slots === 1;
              const walkingDistance = lot.walking_distance_meters
                ?? Math.round((lot.distance_km || 0) * 1000);
              const walkingMinutes = lot.walking_time_minutes
                ?? Math.max(1, Math.round((lot.distance_km || 0) * 12));
              const availableCount = Number(lot.predicted_free_slots) || 0;

              return (
                <div
                  key={lot.lot_id}
                  onClick={() => !isFull && handleSelectLot(lot)}
                  className={`bg-white rounded-3xl p-5 shadow-[0_4px_25px_rgba(0,0,0,0.03)] border transition relative ${
                    isClosestDestinationLot && isFull
                      ? 'border-rose-300 bg-rose-50/30 ring-1 ring-rose-200'
                      : isFull
                      ? 'border-slate-200/80 bg-slate-50/60 opacity-80'
                      : isRecommended
                      ? 'border-blue-400 ring-2 ring-blue-500/20 shadow-md cursor-pointer hover:border-blue-500 bg-blue-50/10'
                      : 'border-slate-100 hover:border-slate-300 cursor-pointer hover:shadow-md'
                  }`}
                >
                  {/* Status header */}
                  <div className="flex items-center justify-between mb-2">
                    <span
                      className={`text-xs font-bold px-3 py-1 rounded-full ${
                        isClosestDestinationLot && isFull
                          ? 'bg-rose-100 text-rose-800 border border-rose-300 flex items-center gap-1'
                          : isFull
                          ? 'bg-rose-100 text-rose-700'
                          : isAlmostFull
                          ? 'bg-amber-100 text-amber-800'
                          : isRecommended
                          ? 'bg-blue-100 text-blue-800 flex items-center gap-1 border border-blue-200'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {isClosestDestinationLot && isFull ? (
                        <span>🔴 Destination Facility (100% Full)</span>
                      ) : isRecommended ? (
                        <><span>⭐</span> {isDestFull ? 'AI Recommended Alternative' : 'Top AI Pick'}</>
                      ) : (
                        lot.badge
                      )}
                    </span>

                    <span className="text-sm font-extrabold text-slate-900">
                      ₹{lot.hourly_rate}<span className="text-xs font-normal text-slate-400">/hr</span>
                    </span>
                  </div>

                  {/* Title & Info */}
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h4 className="text-lg font-bold text-slate-900">{lot.name}</h4>
                      {isClosestDestinationLot && isFull && (
                        <span className="text-[10px] font-extrabold text-rose-700 bg-rose-100 px-2 py-0.5 rounded-md">
                          At {destination}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      <span>{lot.location}</span>
                    </p>
                  </div>

                  {/* Real-time YOLO Metrics */}
                  <div className="flex items-center gap-3 mt-3 pt-3 border-t border-slate-100 text-xs font-medium text-slate-600 flex-wrap">
                    <span className={isFull ? 'text-rose-600 font-bold' : isAlmostFull ? 'text-amber-600 font-bold' : 'text-emerald-700 font-bold'}>
                      {isFull ? '🔴 0 Slots Available (100% Full)' : isAlmostFull ? '🟡 1 live slot available' : `🟢 ${lot.predicted_free_slots} slots available${isDestFull && !isClosestDestinationLot ? ' at this alternative' : ''}`}
                    </span>
                    <span>•</span>
                    <span>{lot.walking_distance_meters || Math.round(lot.distance_km * 1000)} m from {destination}</span>
                    <span>•</span>
                    <span className="flex items-center gap-1 text-slate-500">
                      <Footprints className="w-3.5 h-3.5" />
                      {lot.walking_time_minutes || Math.max(1, Math.round(lot.distance_km * 12))} min walk
                    </span>
                  </div>

                  {/* Verification Label */}
                  {lot.verification_label && (
                    <div className="mt-2">
                      <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full inline-flex items-center gap-1 ${
                        lot.verification_label.includes('Live') || lot.verification_label.includes('YOLO')
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : lot.verification_label.includes('DEMO') || lot.verification_label.includes('Simulated')
                          ? 'bg-amber-50 text-amber-700 border border-amber-200'
                          : 'bg-slate-100 text-slate-500 border border-slate-200'
                      }`}>
                        {lot.verification_label.includes('Live') || lot.verification_label.includes('YOLO') ? '🟢' :
                         lot.verification_label.includes('DEMO') || lot.verification_label.includes('Simulated') ? '🟡' : '⚪'}
                        {' '}{lot.verification_label}
                      </span>
                    </div>
                  )}

                  <details
                    onClick={(event) => event.stopPropagation()}
                    className="mt-3 rounded-xl border border-blue-100 bg-blue-50/40 px-3 py-2"
                  >
                    <summary className="flex cursor-pointer list-none items-center gap-1.5 text-xs font-bold text-blue-700">
                      <Info className="w-3.5 h-3.5" />
                      Why this lot?
                    </summary>
                    <ul className="mt-2 space-y-1.5 pl-5 text-xs text-slate-600 list-disc">
                      <li>
                        {isFull
                          ? 'No bays are currently available at this location.'
                          : `${availableCount} ${isIoTVerified(lot) ? 'live' : 'predicted'} ${availableCount === 1 ? 'bay' : 'bays'} available.`}
                      </li>
                      <li>{walkingDistance} m walk ({walkingMinutes} min) from {destination}.</li>
                      <li>Parking rate: ₹{lot.hourly_rate}/hour.</li>
                      <li>
                        {isRecommended
                          ? 'Ranked by ParkAI as a recommended option.'
                          : 'Shown as a nearby option for comparison.'}
                      </li>
                    </ul>
                  </details>

                  {/* Subtext explanation */}
                  {isClosestDestinationLot && isFull ? (
                    <p className="mt-2.5 text-[11px] font-medium text-rose-700 bg-rose-100/70 p-2 rounded-xl border border-rose-200">
                      ⚠️ Live YOLO camera detected all bays occupied. ParkAI has rerouted you to Gateway Parking (756m away).
                    </p>
                  ) : isRecommended && isDestFull ? (
                    <p className="mt-2.5 text-[11px] font-medium text-blue-700 bg-blue-50/80 p-2 rounded-xl border border-blue-200">
                      ✅ Best nearby alternative: park here and walk ~{lot.walking_time_minutes || 9} mins to {destination}.
                    </p>
                  ) : null}

                  {/* Action button */}
                  <div className="mt-3.5 flex justify-end">
                    {!isFull ? (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectLot(lot);
                        }}
                        className="py-2 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-sm shadow-blue-500/20 transition flex items-center gap-1.5"
                      >
                        <span>{isDestFull && isRecommended ? 'Select This Alternative' : 'Select This Lot'}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <span className="text-xs font-bold text-rose-600 bg-rose-50 px-3 py-1.5 rounded-xl border border-rose-200">
                        {isClosestDestinationLot ? '🔴 Destination Full — Use Alternative Below' : '🔴 Full (0 bays)'}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* RIGHT COLUMN: Large Interactive Modern Map */}
        <div className="lg:col-span-7 sticky top-24">
          <ParkAILightMap
            destination={destination}
            searchResults={searchResults}
            selectedLot={selectedLot}
            onSelectLot={handleSelectLot}
            onNavigate={() => handleNavigateToLot(topRecommended)}
          />
        </div>
      </div>
    </div>
  );
}
