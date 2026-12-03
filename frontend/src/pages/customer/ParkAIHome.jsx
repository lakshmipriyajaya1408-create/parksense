import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MapPin,
  Search,
  Car,
  Star,
  Clock,
  Sparkles,
  Cpu,
  BarChart3,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  Footprints,
  ChevronDown,
} from 'lucide-react';
import { useParkAI } from './ParkAIContext';

// Chennai location suggestions for autocomplete
const CHENNAI_LOCATIONS = [
  'Marina Beach', 'Kapaleeshwarar Temple', 'Chennai Central', 'T. Nagar',
  'Anna Nagar', 'Velachery', 'Adyar', 'Mylapore', 'Nungambakkam',
  'Egmore', 'Vadapalani', 'Tambaram', 'Porur', 'Ambattur', 'Avadi',
  'OMR (Old Mahabalipuram Road)', 'ECR (East Coast Road)',
  'Apollo Hospital', 'Kilpauk Medical College', 'Forum Vijaya Mall',
  'Spencer Plaza', 'Express Avenue Mall', 'Besant Nagar', 'Thiruvanmiyur',
  'Chennai Airport', 'Meenambakkam', 'Pallavaram', 'Chromepet',
  'Guindy', 'Saidapet', 'Ashok Nagar', 'KK Nagar',
  'Sholinganallur', 'Perungudi', 'Thoraipakkam', 'Medavakkam',
  'Korattur', 'Padi', 'Villivakkam', 'Perambur', 'Kolathur',
];

const HOW_IT_WORKS_STEPS = [
  {
    title: 'Understand your trip',
    summary: 'Destination, vehicle and arrival time',
    details: 'Choose where you are going, your vehicle, arrival time and parking preference.',
    icon: MapPin,
    tone: 'blue',
  },
  {
    title: 'Check live parking',
    summary: 'Compare open, reserved and occupied bays',
    details: 'ParkAI checks current lot slot states and hourly prices so you can compare real options.',
    icon: BarChart3,
    tone: 'purple',
  },
  {
    title: 'See recommendations',
    summary: 'Availability, price and walk distance',
    details: 'Recommendations explain the available bays, price and walking distance. If the destination is full, nearby lots are shown instead.',
    icon: Cpu,
    tone: 'green',
  },
  {
    title: 'Reserve and navigate',
    summary: 'Choose a bay and follow your route',
    details: 'Select a parking lot and slot, confirm the reservation, then use the map to reach it.',
    icon: CheckCircle2,
    tone: 'teal',
  },
];

const HOW_IT_WORKS_TONES = {
  blue: { label: 'text-blue-700', icon: 'bg-blue-50 text-blue-600', selected: 'border-blue-200 bg-blue-50/50' },
  purple: { label: 'text-purple-700', icon: 'bg-purple-50 text-purple-600', selected: 'border-purple-200 bg-purple-50/50' },
  green: { label: 'text-emerald-700', icon: 'bg-emerald-50 text-emerald-600', selected: 'border-emerald-200 bg-emerald-50/50' },
  teal: { label: 'text-teal-700', icon: 'bg-teal-50 text-teal-600', selected: 'border-teal-200 bg-teal-50/50' },
};

export function ParkAIHome() {
  const navigate = useNavigate();
  const {
    destination,
    setDestination,
    setSearchVehicleType,
    setSearchPreference,
    setSearchArrivalTime,
    searchDestination,
    searchResults,
    isLoadingSearch,
    searchError,
    selectedLot,
    setSelectedLot,
  } = useParkAI();

  // Search Controls
  const [destinationInput, setDestinationInput] = useState(destination || 'Marina Beach');
  const [vehicleType, setVehicleType] = useState('Car');
  const [preference, setPreference] = useState('Nearest + Affordable');
  const [arrivalTime, setArrivalTime] = useState('6:30 PM');
  const [activeHowItWorksStep, setActiveHowItWorksStep] = useState(0);
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const inputRef = useRef(null);
  const recommendations = searchResults?.recommendations || [];
  const recommendedLot = (
    recommendations.find((lot) => lot.lot_id === searchResults?.recommended_lot_id)
    || recommendations.find((lot) => !lot.is_full && Number(lot.predicted_free_slots) > 0)
  );
  const predictedSlotsShown = recommendations.reduce(
    (total, lot) => total + Math.max(0, Number(lot.predicted_free_slots) || 0),
    0
  );
  const displayedRecommendations = recommendations.slice(0, 3);

  useEffect(() => {
    setDestinationInput(destination || 'Marina Beach');
  }, [destination]);

  const handleDestinationChange = (val) => {
    setDestinationInput(val);
    if (val.trim().length >= 1) {
      const q = val.toLowerCase();
      const filtered = CHENNAI_LOCATIONS.filter((loc) => loc.toLowerCase().includes(q)).slice(0, 6);
      setSuggestions(filtered);
      setShowSuggestions(filtered.length > 0);
    } else {
      setSuggestions([]);
      setShowSuggestions(false);
    }
  };

  const handleSuggestionSelect = (loc) => {
    setDestinationInput(loc);
    setSuggestions([]);
    setShowSuggestions(false);
    inputRef.current?.focus();
  };

  const handleFindParking = (e) => {
    if (e) e.preventDefault();
    const query = destinationInput.trim();
    if (!query) return;
    setShowSuggestions(false);
    // Sync all search params to context
    setSearchVehicleType(vehicleType);
    setSearchPreference(preference);
    setSearchArrivalTime(arrivalTime);
    searchDestination(query, {
      vehicle_type: vehicleType,
      preference,
      arrival_time: arrivalTime,
    });
    setDestination(query);
    navigate('/find-parking');
  };

  const handleSelectRecommendation = (lot) => {
    if (!lot) return;
    setSelectedLot({
      ...selectedLot,
      id: lot.lot_id,
      name: lot.name,
      location: lot.location,
      distance: `${lot.walking_distance_meters ?? Math.round(lot.distance_km * 1000)} m`,
      distanceKm: lot.distance_km,
      walkTime: lot.walking_time_minutes ? `${lot.walking_time_minutes} min` : 'Unavailable',
      driveTime: lot.travel_time_minutes ? `${lot.travel_time_minutes} min` : 'Unavailable',
      hourlyRate: lot.hourly_rate,
      totalSlots: lot.total_slots,
      availableSlots: lot.predicted_free_slots,
      occupiedSlots: Math.max(0, lot.total_slots - lot.predicted_free_slots),
      availabilityStatus: lot.status_label || (lot.is_full ? 'Full' : 'Available'),
      isFull: lot.is_full,
      badge: lot.badge,
      coords: lot.coords,
      walkDistanceMeters: lot.walking_distance_meters,
      walkTimeMinutes: lot.walking_time_minutes,
      driveTimeMinutes: lot.travel_time_minutes,
    });
    navigate(`/parking-details/${lot.lot_id}`);
  };

  return (
    <div className="space-y-0 text-slate-800 font-sans selection:bg-blue-100 selection:text-blue-900 overflow-x-hidden">

      {/* ====================================================
          1. HERO SECTION (Proper 50/50 2-Column Desktop Grid)
      ==================================================== */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#eaf2fd] via-[#f1f6fd] to-[#f8faff] pt-10 pb-16 sm:pt-14 sm:pb-20 lg:pt-16 lg:pb-24">
        {/* Soft blue background accents */}
        <div className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 bg-blue-200/40 rounded-full blur-3xl -z-10" />
        <div className="pointer-events-none absolute top-1/2 -right-24 w-96 h-96 bg-indigo-200/30 rounded-full blur-3xl -z-10" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 xl:gap-14 items-center">

            {/* ── LEFT COLUMN (50% Width): Text + Search Card ── */}
            <div className="w-full space-y-6">

              {/* Badge */}
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-100/80 text-blue-700 text-xs font-semibold tracking-wide border border-blue-200/60 shadow-sm">
                <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                <span>Next-Gen AI Mobility</span>
              </div>

              {/* Main Heading */}
              <div className="space-y-1">
                <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-black text-slate-900 tracking-tight leading-[1.08]">
                  Find parking
                </h1>
                <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-black text-blue-600 tracking-tight leading-[1.08]">
                  before you arrive.
                </h1>
              </div>

              {/* Subtitle / Description */}
              <p className="text-slate-600 text-sm sm:text-base leading-relaxed max-w-lg">
                AI-powered parking recommendations based on your destination, vehicle, availability, demand and preferences.
              </p>

              {/* ── Search Card (Completely Visible, Zero Clipping) ── */}
              <form
                onSubmit={handleFindParking}
                className="bg-white rounded-3xl p-5 sm:p-6 shadow-[0_12px_36px_rgba(37,99,235,0.08)] border border-blue-100/80 space-y-3.5"
              >
                {/* 2x2 Grid of Fields */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">

                  {/* 1. Destination Field */}
                  <div className="bg-slate-50/90 hover:bg-slate-50 focus-within:bg-white rounded-2xl p-2.5 sm:p-3 border border-slate-200/80 focus-within:border-blue-500 transition relative">
                    <label className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                      <MapPin className="w-3 h-3 text-blue-600" />
                      <span>Where are you going?</span>
                    </label>
                    <div className="flex items-center gap-1.5">
                      <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <input
                        ref={inputRef}
                        type="text"
                        value={destinationInput}
                        onChange={(e) => handleDestinationChange(e.target.value)}
                        onFocus={() => destinationInput.length >= 1 && suggestions.length > 0 && setShowSuggestions(true)}
                        onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
                        placeholder="Marina Beach, Chennai Central..."
                        autoComplete="off"
                        className="w-full bg-transparent text-xs sm:text-sm font-semibold text-slate-900 placeholder-slate-400 focus:outline-none"
                      />
                    </div>
                    {/* Autocomplete Dropdown */}
                    {showSuggestions && suggestions.length > 0 && (
                      <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-blue-100 rounded-2xl shadow-xl z-50 overflow-hidden">
                        {suggestions.map((loc) => (
                          <button
                            key={loc}
                            type="button"
                            onMouseDown={() => handleSuggestionSelect(loc)}
                            className="w-full text-left px-4 py-2.5 text-sm text-slate-700 hover:bg-blue-50 hover:text-blue-700 font-medium flex items-center gap-2 transition"
                          >
                            <MapPin className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                            {loc}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* 2. Vehicle Field */}
                  <div className="bg-slate-50/90 hover:bg-slate-50 rounded-2xl p-2.5 sm:p-3 border border-slate-200/80 relative">
                    <label className="flex items-center gap-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                      <Car className="w-3 h-3 text-slate-500" />
                      <span>Vehicle</span>
                    </label>
                    <div className="relative">
                      <select
                        value={vehicleType}
                        onChange={(e) => setVehicleType(e.target.value)}
                        className="w-full bg-transparent text-xs sm:text-sm font-semibold text-slate-800 pr-5 appearance-none focus:outline-none cursor-pointer"
                      >
                        <option>Car</option>
                        <option>Bike</option>
                        <option>SUV</option>
                        <option>Auto</option>
                      </select>
                      <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-0 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  </div>

                  {/* 3. Parking Preference Field */}
                  <div className="bg-slate-50/90 hover:bg-slate-50 rounded-2xl p-2.5 sm:p-3 border border-slate-200/80 relative">
                    <label className="flex items-center gap-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                      <Star className="w-3 h-3 text-amber-500" />
                      <span>Preference</span>
                    </label>
                    <div className="relative">
                      <select
                        value={preference}
                        onChange={(e) => setPreference(e.target.value)}
                        className="w-full bg-transparent text-xs sm:text-sm font-semibold text-slate-800 pr-5 appearance-none focus:outline-none cursor-pointer truncate"
                      >
                        <option>Nearest + Affordable</option>
                        <option>Nearest Distance</option>
                        <option>Cheapest Rate</option>
                        <option>Best Covered</option>
                      </select>
                      <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-0 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  </div>

                  {/* 4. Arrival Time Field */}
                  <div className="bg-slate-50/90 hover:bg-slate-50 rounded-2xl p-2.5 sm:p-3 border border-slate-200/80 relative">
                    <label className="flex items-center gap-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                      <Clock className="w-3 h-3 text-slate-500" />
                      <span>Arrival</span>
                    </label>
                    <div className="relative">
                      <select
                        value={arrivalTime}
                        onChange={(e) => setArrivalTime(e.target.value)}
                        className="w-full bg-transparent text-xs sm:text-sm font-semibold text-slate-800 pr-5 appearance-none focus:outline-none cursor-pointer"
                      >
                        <option>6:30 PM</option>
                        <option>7:00 PM</option>
                        <option>7:30 PM</option>
                        <option>Now</option>
                      </select>
                      <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-0 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  </div>

                </div>

                {/* 5. Find Smart Parking Button (Full Width, Never Clipped) */}
                <button
                  type="submit"
                  className="w-full py-3.5 sm:py-4 px-6 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold text-sm sm:text-base shadow-lg shadow-blue-500/25 transition duration-150 flex items-center justify-center gap-2 group cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>✦ Find Smart Parking →</span>
                </button>
              </form>

            </div>

            {/* ── RIGHT COLUMN (50% Width): Image + Floating AI Cards ── */}
            <div className="w-full relative mt-4 lg:mt-0">
              <div className="relative mx-auto max-w-lg lg:max-w-none pb-6 lg:pb-10">

                {/* Main Visual Image Card */}
                <div className="relative rounded-[2rem] overflow-hidden shadow-[0_20px_50px_rgba(37,99,235,0.12)] border-4 border-white bg-slate-100">
                  <img
                    src={`${import.meta.env.BASE_URL}images/chennai-central-aerial.png`}
                    alt="Aerial view of Chennai Central Railway Station"
                    className="w-full h-72 sm:h-80 md:h-[390px] object-cover object-center transform hover:scale-105 transition duration-700"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/40 via-transparent to-transparent pointer-events-none" />
                </div>

                {/* OVERLAY 1: Top-Right Floating Pill (AI is analyzing) */}
                <div className="absolute top-4 right-4 bg-white/95 backdrop-blur-md rounded-2xl px-3.5 py-2 shadow-xl border border-blue-50 flex items-center gap-2.5 z-10 animate-in fade-in duration-300">
                  <div className="w-7 h-7 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600">
                    <Cpu className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-blue-500 " />
                      <p className="text-xs font-bold text-slate-900 leading-tight">
                        {isLoadingSearch ? 'AI is checking' : searchResults?._usingFallback ? 'Demo results' : 'AI recommendations'}
                      </p>
                    </div>
                    <p className="text-[10px] text-slate-500">
                      {isLoadingSearch
                        ? `Searching near ${destination}…`
                        : searchResults
                          ? `${recommendations.length} options near ${destination}`
                          : 'Search for a destination'}
                    </p>
                  </div>
                </div>

                {/* OVERLAY 2: Bottom-Right Large AI Parking Analysis Card */}
                <div className="absolute -bottom-2 right-2 sm:right-4 bg-white/95 backdrop-blur-md rounded-3xl p-4 sm:p-5 shadow-2xl border border-blue-100/90 w-[270px] sm:w-[295px] space-y-2.5 z-20">

                  {/* Card Header */}
                  <div className="flex items-center gap-2.5 border-b border-slate-100 pb-2">
                    <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold text-xs shadow-md shadow-blue-500/25">
                      🤖
                    </div>
                    <div>
                      <h4 className="text-xs sm:text-sm font-extrabold text-slate-900">AI Parking Analysis</h4>
                      <p className="text-[10px] text-slate-500 flex items-center gap-1">
                        <span className="text-blue-600">⭐</span>
                        {isLoadingSearch
                          ? 'Checking parking near your destination…'
                          : searchResults?._usingFallback
                            ? 'Demo results — live data unavailable'
                            : `${recommendations.length} planner recommendations`}
                      </p>
                    </div>
                  </div>

                  {/* Planner metrics */}
                  <div className="space-y-1 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-slate-600 font-medium">
                        <span className="w-2 h-2 rounded-full bg-emerald-500" />
                        <span>Predicted free in results</span>
                      </span>
                      <span className="font-extrabold text-slate-900">
                        {searchResults?._usingFallback ? 'Demo' : searchResults ? predictedSlotsShown : '—'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-slate-600 font-medium">
                        <span className="w-2 h-2 rounded-full bg-amber-400" />
                        <span>Destination</span>
                      </span>
                      <span className="font-extrabold text-slate-900">
                        {searchResults
                          ? searchResults._usingFallback
                            ? 'Demo'
                            : searchResults.is_destination_parking_full
                              ? 'Parking full'
                              : 'Options found'
                          : '—'}
                      </span>
                    </div>
                  </div>

                  {/* AI planner recommendation */}
                  <div className="bg-gradient-to-r from-amber-50/90 to-yellow-50/70 border border-amber-200/80 rounded-2xl p-2.5 flex items-center justify-between">
                    <div>
                      <p className="text-[9px] font-bold text-amber-800 uppercase tracking-wider">
                        🏆 AI RECOMMENDATION
                      </p>
                      <p className="text-xs sm:text-sm font-extrabold text-slate-900 mt-0.5">
                        {recommendedLot?.name || (isLoadingSearch ? 'Searching…' : 'No available lot found')}
                      </p>
                      <p className="text-[10px] text-slate-500 flex items-center gap-1 mt-0.5">
                        <Footprints className="w-3 h-3 text-slate-400" />
                        <span>
                          {recommendedLot?.walking_time_minutes
                            ? `${recommendedLot.walking_time_minutes} min walk`
                            : searchResults?._usingFallback ? 'Demo estimate' : 'Walk estimate unavailable'}
                        </span>
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleSelectRecommendation(recommendedLot)}
                      disabled={!recommendedLot}
                      className="w-7 h-7 rounded-xl bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center shadow-sm transition cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
                      title={recommendedLot ? `View ${recommendedLot.name}` : 'No recommended lot available'}
                    >
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                </div>

              </div>
            </div>

          </div>
        </div>
      </section>

      {/* ====================================================
          2. INTERACTIVE PARKAI JOURNEY
      ==================================================== */}
      <section id="how-it-works" className="bg-white py-16 sm:py-20 border-t border-slate-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-xl mx-auto mb-10">
            <div className="flex items-center justify-center gap-3 mb-2">
              <div className="w-10 h-0.5 bg-blue-200" />
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                How ParkAI works
              </h2>
              <div className="w-10 h-0.5 bg-blue-200" />
            </div>
            <p className="text-slate-500 text-sm">
              Explore each step of your search, recommendation and reservation.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {HOW_IT_WORKS_STEPS.map((step, index) => {
              const StepIcon = step.icon;
              const tone = HOW_IT_WORKS_TONES[step.tone];
              const isSelected = activeHowItWorksStep === index;

              return (
                <div key={step.title} className="relative">
                  <button
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setActiveHowItWorksStep(index)}
                    className={`w-full h-full min-h-[190px] rounded-2xl border p-5 text-center transition ${
                      isSelected
                        ? `${tone.selected} shadow-sm`
                        : 'border-slate-100 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <span className={`text-[11px] font-black tracking-wider ${tone.label}`}>
                      STEP 0{index + 1}
                    </span>
                    <span className={`mx-auto mt-2 w-14 h-14 rounded-full flex items-center justify-center ${tone.icon}`}>
                      <StepIcon className="w-6 h-6" />
                    </span>
                    <span className="block mt-3 text-sm font-bold text-slate-900">{step.title}</span>
                    <span className="block mt-1 text-xs leading-relaxed text-slate-500">{step.summary}</span>
                  </button>
                  {index < HOW_IT_WORKS_STEPS.length - 1 && (
                    <ArrowRight className="hidden lg:block absolute -right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300 z-10" />
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-5 rounded-2xl border border-slate-100 bg-slate-50 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div aria-live="polite">
              <p className="text-[11px] font-bold uppercase tracking-wider text-blue-700">
                Step 0{activeHowItWorksStep + 1} of 04
              </p>
              <h3 className="mt-1 text-base font-bold text-slate-900">
                {HOW_IT_WORKS_STEPS[activeHowItWorksStep].title}
              </h3>
              <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-600">
                {HOW_IT_WORKS_STEPS[activeHowItWorksStep].details}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                if (activeHowItWorksStep === HOW_IT_WORKS_STEPS.length - 1) {
                  navigate('/find-parking');
                } else {
                  setActiveHowItWorksStep((step) => step + 1);
                }
              }}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-700 transition"
            >
              {activeHowItWorksStep === HOW_IT_WORKS_STEPS.length - 1 ? 'Try parking search' : 'Next step'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* ====================================================
          3. YOUR PARKING SITUATION (3 Cards + 1 Dark Value Card)
      ==================================================== */}
      <section className="bg-gradient-to-b from-white via-[#f0f4fc]/60 to-[#eaf1fd]/40 py-16 sm:py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">

          {/* Section Container Card */}
          <div className="bg-[#f5f8ff]/80 rounded-[2.5rem] p-6 sm:p-10 border border-blue-100/70 shadow-sm space-y-8">

            {/* Header */}
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-100/80 text-blue-700 text-xs font-bold mb-2">
                <Sparkles className="w-3 h-3 text-blue-600" />
                <span>Your parking situation</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                {isLoadingSearch
                  ? `Checking parking near ${destination}…`
                  : searchResults
                    ? <>AI found <span className="text-blue-600">{recommendations.length} parking options</span> near {destination}.</>
                    : `Search for parking near ${destination}.`}
              </h2>
              {searchResults?._usingFallback && (
                <p role="status" className="mt-2 text-xs font-semibold text-amber-800">
                  Demo results only — live parking availability could not be verified.
                </p>
              )}
              {searchError && !searchResults?._usingFallback && (
                <p role="status" className="mt-2 text-xs font-semibold text-slate-600">{searchError}</p>
              )}
            </div>

            {/* Trip-planner recommendations plus service details */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              {displayedRecommendations.map((lot) => {
                const isAiPick = lot.lot_id === searchResults?.recommended_lot_id;
                const freeSlots = Math.max(0, Number(lot.predicted_free_slots) || 0);
                const isFull = Boolean(lot.is_full) || freeSlots === 0;
                return (
                  <div key={lot.lot_id} className={`lg:col-span-3 min-h-72 bg-white rounded-3xl p-3.5 shadow-sm relative flex flex-col justify-between hover:shadow-xl transition ${isAiPick ? 'border border-slate-300 ring-1 ring-slate-100' : 'border border-slate-200/80'}`}>
                    <div className="space-y-3">
                      <div className="relative h-32 rounded-2xl overflow-hidden bg-slate-100">
                        <img
                          src="https://images.unsplash.com/photo-1506521781263-d8422e82f27a?auto=format&fit=crop&w=600&q=80"
                          alt="Parking facility"
                          className="w-full h-full object-cover"
                        />
                        <div className={`absolute top-2 left-2 text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full shadow-sm ${isFull ? 'bg-rose-600' : isAiPick ? 'bg-blue-600' : 'bg-slate-700'}`}>
                          {isFull ? 'Full at arrival' : isAiPick ? 'AI Recommended' : 'Nearby option'}
                        </div>
                      </div>

                      <div>
                        <h3 className="text-sm font-extrabold text-slate-900">{lot.name}</h3>
                        <p className={`font-bold text-sm mt-0.5 ${isFull ? 'text-rose-600' : 'text-emerald-600'}`}>
                          {isFull ? 'No predicted spaces' : `${freeSlots} predicted free`}
                        </p>
                        {searchResults?._usingFallback && (
                          <p className="mt-1 text-[10px] font-semibold text-amber-700">Demo data only</p>
                        )}
                      </div>

                      <div className="space-y-1 text-xs text-slate-500 pt-1 border-t border-slate-100">
                        <p className="flex items-center gap-1.5">
                          <Car className="w-3.5 h-3.5 text-slate-400" />
                          <span className="font-semibold text-slate-700">₹{lot.hourly_rate}/hour</span>
                        </p>
                        <p className="flex items-center gap-1.5">
                          <Footprints className="w-3.5 h-3.5 text-slate-400" />
                          <span>
                            {lot.walking_distance_meters != null
                              ? `${lot.walking_distance_meters} m walk${lot.walking_time_minutes != null ? ` · ${lot.walking_time_minutes} min` : ''}`
                              : 'Walking distance unavailable'}
                          </span>
                        </p>
                        {lot.recommended_slot_number && lot.recommended_slot_number !== 'None' && (
                          <p className="text-[11px] font-medium text-slate-600">
                            Suggested bay {lot.recommended_slot_number} — not reserved
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="pt-3 flex justify-end">
                      <button
                        type="button"
                        onClick={() => handleSelectRecommendation(lot)}
                        className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 hover:bg-blue-600 hover:text-white flex items-center justify-center transition shadow-sm"
                        aria-label={`View ${lot.name}`}
                      >
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}

              {!displayedRecommendations.length && (
                <div className="lg:col-span-9 flex min-h-48 items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">
                  {isLoadingSearch
                    ? 'Searching the trip planner for parking options…'
                    : searchError || 'No parking recommendations are available for this destination yet.'}
                </div>
              )}

              {/* ── CARD 4: DARK NAVY VALUE CARD ── */}
              <div className="lg:col-span-3 min-h-72 bg-gradient-to-br from-[#1e293b] via-[#0f172a] to-[#1e1b4b] text-white rounded-3xl p-5 shadow-xl flex flex-col justify-between">
                {(() => {
                  const totalFree = displayedRecommendations.reduce(
                    (total, lot) => total + Math.max(0, Number(lot.predicted_free_slots) || 0),
                    0
                  );
                  const recommended = displayedRecommendations.find(
                    (lot) => lot.lot_id === searchResults?.recommended_lot_id
                  );
                  return (
                    <>
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <div className="w-10 h-10 rounded-2xl bg-blue-500/20 border border-blue-400/30 flex items-center justify-center text-blue-300">
                            <BarChart3 className="w-5 h-5" />
                          </div>
                          <span className="rounded-full bg-emerald-400/10 px-2.5 py-1 text-[10px] font-bold text-emerald-300 border border-emerald-400/20">
                            LIVE ESTIMATE
                          </span>
                        </div>

                        <div>
                          <p className="text-xs font-semibold text-slate-400">Available near</p>
                          <h4 className="mt-0.5 text-base font-extrabold leading-snug">{destination}</h4>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-3">
                            <p className="text-2xl font-black text-blue-300">{totalFree}</p>
                            <p className="mt-1 text-[10px] font-semibold text-slate-300">Predicted spaces</p>
                          </div>
                          <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-3">
                            <p className="text-2xl font-black text-emerald-300">{displayedRecommendations.length}</p>
                            <p className="mt-1 text-[10px] font-semibold text-slate-300">Parking options</p>
                          </div>
                        </div>

                        {recommended && (
                          <div className="rounded-2xl border border-blue-400/20 bg-blue-500/10 p-3">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-blue-300">Top recommendation</p>
                            <p className="mt-1 text-xs font-bold text-white">{recommended.name}</p>
                            {recommended.recommended_slot_number && (
                              <p className="mt-1 text-[10px] text-slate-300">
                                Suggested bay {recommended.recommended_slot_number}
                              </p>
                            )}
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => recommended ? handleSelectRecommendation(recommended) : navigate('/find-parking')}
                        className="mt-4 w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-blue-950/30 transition"
                      >
                        <span>{recommended ? 'Reserve Top Pick' : 'Explore Parking'}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </>
                  );
                })()}
              </div>

            </div>

          </div>

        </div>
      </section>

    </div>
  );
}
