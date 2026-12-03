import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Navigation,
  MapPin,
  Clock,
  Sparkles,
  ArrowRight,
  Car,
  Compass,
  CheckCircle2,
  AlertTriangle,
  DollarSign,
  TrendingUp,
  Cpu,
  Layers,
  Search,
  ExternalLink,
  Footprints,
  ShieldCheck,
  AlertCircle
} from 'lucide-react';
import { predictionApi } from '../api/predictionApi';
import { InteractiveRouteMap } from '../components/InteractiveRouteMap';
import { LoadingState } from '../components/LoadingState';
import { ErrorState } from '../components/ErrorState';
import { parseApiError } from '../utils/errors';
import { formatTime, formatDateTime } from '../utils/date';

const POPULAR_DESTINATIONS = [
  { label: 'Kapaleeshwarar Temple', area: 'Mylapore Temple & Tank' },
  { label: 'Nungambakkam', area: 'Nungambakkam High Road' },
  { label: 'Chennai Central', area: 'Central Railway Hub' },
  { label: 'West Tambaram', area: 'Tambaram Market & Station' },
  { label: 'Kilpauk', area: 'Dean Campus & Hospital' },
  { label: 'Guindy', area: 'Tech Park & IJEC' },
  { label: 'Velachery', area: 'South City Mall' },
  { label: 'Airport', area: 'North Terminal Level' },
];

export function TripPlanner() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [source, setSource] = useState('My Current Location');
  const [destination, setDestination] = useState(() => searchParams.get('dest') || 'Kapaleeshwarar Temple');
  const [travelMinutes, setTravelMinutes] = useState(25);
  const [durationHours, setDurationHours] = useState(2);

  const [isSearching, setIsSearching] = useState(false);
  const [results, setResults] = useState(null);
  const [selectedLot, setSelectedLot] = useState(null);
  const [error, setError] = useState(null);
  const [sortBy, setSortBy] = useState('ai_score'); // 'ai_score' | 'distance' | 'price' | 'vacancy'

  // Run initial AI search on mount
  useEffect(() => {
    executeSearch(destination);
  }, []);

  const executeSearch = async (targetDest = destination) => {
    if (!targetDest || !targetDest.trim()) return;

    setIsSearching(true);
    setError(null);

    try {
      const data = await predictionApi.planTrip({
        source: source.trim() || 'My Current Location',
        destination: targetDest.trim(),
        travel_time_minutes: Number(travelMinutes),
        duration_hours: Number(durationHours),
      });
      setResults(data);
      // Default selected lot to the top available recommendation
      const topAvail = data.recommendations?.find((r) => !r.is_full && r.predicted_free_slots > 0) || data.recommendations?.[0];
      setSelectedLot(topAvail || null);
    } catch (err) {
      setError(parseApiError(err));
    } finally {
      setIsSearching(false);
    }
  };

  const handleSearchSubmit = (e) => {
    if (e) e.preventDefault();
    executeSearch(destination);
  };

  const handleSelectPopularDest = (destLabel) => {
    setDestination(destLabel);
    executeSearch(destLabel);
  };

  const handleBookSlot = (rec) => {
    if (!rec) return;
    const startTimeIso = results?.eta ? new Date(results.eta).toISOString() : new Date().toISOString();
    const endTime = results?.eta ? new Date(results.eta) : new Date();
    endTime.setHours(endTime.getHours() + Number(durationHours));
    const endTimeIso = endTime.toISOString();

    const params = new URLSearchParams({
      lot_id: String(rec.lot_id),
      slot_id: String(rec.recommended_slot_id || ''),
      start_time: startTimeIso,
      end_time: endTimeIso,
    });
    navigate(`/booking?${params.toString()}`);
  };

  const handleViewLiveMap = (lotId) => {
    navigate(`/parking?lot_id=${lotId}`);
  };

  // Sort recommendations
  const sortedRecommendations = [...(results?.recommendations || [])].sort((a, b) => {
    if (sortBy === 'distance') return a.distance_km - b.distance_km;
    if (sortBy === 'price') return a.price_quote - b.price_quote;
    if (sortBy === 'vacancy') return b.free_probability - a.free_probability;
    return b.ai_score - a.ai_score;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Page Header */}
      <div className="glass-panel rounded-3xl p-6 md:p-8 border border-blue-500/30">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-mono text-blue-400 uppercase tracking-widest flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-400 " />
              AI Intelligent Destination Parking Assistant
            </span>
            <h1 className="text-2xl md:text-3xl font-extrabold text-white mt-1">
              Find & Reserve Parking at Your Destination
            </h1>
            <p className="text-xs text-slate-400 font-mono mt-1">
              If the closest parking to your destination is full, ParkSense AI automatically scans nearby alternatives and guides you with pedestrian walking routes.
            </p>
          </div>

          <div className="hidden lg:flex items-center gap-2 text-[11px] font-mono text-slate-400 bg-slate-900/90 p-3 rounded-2xl border border-slate-800">
            <span className="text-blue-400 font-bold">1. Select Destination</span>
            <span>→</span>
            <span className="text-rose-400 font-bold">2. If Full → AI Reroutes</span>
            <span>→</span>
            <span className="text-emerald-400 font-bold">3. Walk to Destination</span>
          </div>
        </div>

        {/* Route Planner Search Controls */}
        <form onSubmit={handleSearchSubmit} className="mt-6 pt-6 border-t border-slate-800/80 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Source */}
            <div>
              <label className="block text-[11px] font-mono text-slate-400 uppercase tracking-wider mb-1">
                Starting Location
              </label>
              <div className="relative">
                <Compass className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                <input
                  type="text"
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                  placeholder="e.g. Airport, Guindy, My Location"
                  className="w-full bg-slate-900/90 border border-slate-800 rounded-xl pl-9 pr-3 py-2.5 text-xs text-slate-200 font-mono focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            {/* Destination */}
            <div>
              <label className="block text-[11px] font-mono text-blue-400 uppercase tracking-wider mb-1 font-bold">
                Destination *
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-blue-400 absolute left-3 top-3" />
                <input
                  type="text"
                  required
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  placeholder="e.g. Kapaleeshwarar Temple, Mylapore"
                  className="w-full bg-slate-900/90 border border-blue-500/50 rounded-xl pl-9 pr-3 py-2.5 text-xs text-white font-mono font-bold focus:outline-none focus:border-blue-400 shadow-sm"
                />
              </div>
            </div>

            {/* Travel Time to ETA */}
            <div>
              <label className="block text-[11px] font-mono text-slate-400 uppercase tracking-wider mb-1">
                Travel Time / ETA
              </label>
              <div className="relative">
                <Clock className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                <select
                  value={travelMinutes}
                  onChange={(e) => setTravelMinutes(Number(e.target.value))}
                  className="w-full bg-slate-900/90 border border-slate-800 rounded-xl pl-9 pr-3 py-2.5 text-xs text-slate-200 font-mono focus:outline-none focus:border-blue-500"
                >
                  <option value={15}>Arriving in 15 mins</option>
                  <option value={25}>Arriving in 25 mins (Standard)</option>
                  <option value={30}>Arriving in 30 mins</option>
                  <option value={45}>Arriving in 45 mins</option>
                  <option value={60}>Arriving in 1 hour</option>
                </select>
              </div>
            </div>

            {/* Duration */}
            <div>
              <label className="block text-[11px] font-mono text-slate-400 uppercase tracking-wider mb-1">
                Parking Duration
              </label>
              <div className="relative">
                <Car className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                <select
                  value={durationHours}
                  onChange={(e) => setDurationHours(Number(e.target.value))}
                  className="w-full bg-slate-900/90 border border-slate-800 rounded-xl pl-9 pr-3 py-2.5 text-xs text-slate-200 font-mono focus:outline-none focus:border-blue-500"
                >
                  <option value={1}>1 Hour</option>
                  <option value={2}>2 Hours</option>
                  <option value={3}>3 Hours</option>
                  <option value={4}>4 Hours</option>
                </select>
              </div>
            </div>
          </div>

          {/* Quick Destination Chips */}
          <div className="flex items-center gap-2 flex-wrap pt-2">
            <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider">
              Quick Select:
            </span>
            {POPULAR_DESTINATIONS.map((dest) => (
              <button
                key={dest.label}
                type="button"
                onClick={() => handleSelectPopularDest(dest.label)}
                className={`text-[11px] font-mono px-3 py-1.5 rounded-full border transition flex items-center gap-1.5 ${
                  destination.toLowerCase() === dest.label.toLowerCase()
                    ? 'bg-blue-500 text-slate-950 border-blue-400 font-bold shadow-sm'
                    : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                }`}
              >
                {dest.label.includes('Temple') && <span>🛕</span>}
                <span>{dest.label}</span>
              </button>
            ))}
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={isSearching || !destination.trim()}
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-400 hover:to-blue-500 text-slate-950 font-bold text-xs uppercase tracking-wider font-mono shadow-sm transition disabled:opacity-50 flex items-center gap-2"
            >
              <Sparkles className="w-4 h-4" />
              <span>{isSearching ? 'AI Analyzing Nearby Vacancy...' : 'Search & Plan with AI'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Error state */}
      {error && <ErrorState error={error} onRetry={() => executeSearch()} />}

      {/* Loading state */}
      {isSearching && (
        <LoadingState message="AI checking parking facilities and walking paths near destination..." />
      )}

      {/* MAP-FIRST MAIN INTERFACE */}
      {results && !isSearching && (
        <div className="space-y-8">
          {/* Main Visual Interactive Map with Floating AI Recommendation Card */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Navigation className="w-4 h-4 text-blue-400" />
                <h2 className="text-base font-bold text-white uppercase tracking-wider font-mono">
                  Interactive Geospatial Route & Walking Map
                </h2>
              </div>
              <span className="text-xs font-mono text-slate-400">
                Live YOLO occupancy + Walking route telemetry
              </span>
            </div>

            <InteractiveRouteMap
              results={results}
              selectedLot={selectedLot}
              onSelectLot={(lot) => setSelectedLot(lot)}
              onBookSlot={handleBookSlot}
            />
          </div>

          {/* AI Decision Explanation Banner */}
          {results.ai_reasoning && (
            <div className="p-4 rounded-2xl bg-blue-950/40 border border-blue-500/40 flex items-start gap-3 font-mono text-xs text-blue-200">
              <Cpu className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
              <div>
                <span className="text-blue-400 font-bold uppercase tracking-wider block mb-0.5">
                  AI Proximity Intelligence Summary
                </span>
                <p className="text-slate-300 leading-relaxed">
                  {results.ai_reasoning}
                </p>
              </div>
            </div>
          )}

          {/* Detailed Facilities Breakdown List */}
          <div className="space-y-4 pt-4 border-t border-slate-800">
            <div className="flex items-center justify-between flex-wrap gap-4 font-mono text-xs">
              <div>
                <span className="text-slate-400">
                  Detailed breakdown of <strong className="text-white">{sortedRecommendations.length}</strong> nearby parking facilities
                </span>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-slate-500 text-[11px]">SORT BY:</span>
                {[
                  { id: 'ai_score', label: 'AI Score' },
                  { id: 'distance', label: 'Distance' },
                  { id: 'vacancy', label: 'Vacancy' },
                  { id: 'price', label: 'Price' },
                ].map((s) => (
                  <button
                    key={s.id}
                    onClick={() => setSortBy(s.id)}
                    className={`px-3 py-1 rounded-lg border transition ${
                      sortBy === s.id
                        ? 'bg-blue-500/20 text-blue-300 border-blue-500 font-bold'
                        : 'border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Cards List */}
            <div className="space-y-4">
              {sortedRecommendations.map((rec) => {
                const isFull = rec.is_full || rec.predicted_free_slots === 0;
                const isSelected = selectedLot?.lot_id === rec.lot_id;
                const isAiRecommended = rec.badge?.includes('Alternative') || rec.badge?.includes('Top AI');

                return (
                  <div
                    key={rec.lot_id}
                    onClick={() => setSelectedLot(rec)}
                    className={`glass-panel rounded-2xl p-5 md:p-6 border transition relative cursor-pointer ${
                      isFull
                        ? 'border-rose-900/50 bg-rose-950/10 hover:border-rose-700/60'
                        : isAiRecommended
                        ? 'border-blue-500/60 shadow-sm bg-slate-900/80 ring-1 ring-blue-500/40'
                        : isSelected
                        ? 'border-blue-500/40 bg-slate-900/60'
                        : 'border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    {/* Top Pick Banner */}
                    {isAiRecommended && !isFull && (
                      <div className="absolute top-0 right-0 bg-gradient-to-l from-blue-500 to-blue-600 text-slate-950 font-mono font-bold text-[10px] uppercase tracking-wider py-1 px-4 rounded-bl-xl shadow-md flex items-center gap-1.5">
                        <Sparkles className="w-3 h-3" />
                        AI RECOMMENDED ALTERNATIVE
                      </div>
                    )}

                    {isFull && (
                      <div className="absolute top-0 right-0 bg-rose-600 text-white font-mono font-bold text-[10px] uppercase tracking-wider py-1 px-4 rounded-bl-xl shadow-md flex items-center gap-1.5">
                        <AlertCircle className="w-3 h-3" />
                        PARKING FULL
                      </div>
                    )}

                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                      {/* Left: Lot Information */}
                      <div className="space-y-2 flex-1">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider border ${
                              isFull
                                ? 'bg-rose-950 text-rose-400 border-rose-800'
                                : 'bg-blue-950/80 text-blue-400 border-blue-800/80'
                            }`}
                          >
                            {rec.badge}
                          </span>
                          <h3 className="text-lg font-bold text-white capitalize">{rec.name}</h3>
                          <span className="text-xs font-mono text-slate-500">
                            (Lot #{rec.lot_id})
                          </span>
                        </div>

                        <p className="text-xs font-mono text-slate-400 flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                          <span>{rec.location}</span>
                          <span className="text-slate-600">•</span>
                          <span className="text-blue-400 font-bold">{rec.distance_km} km drive</span>
                          <span className="text-slate-600">•</span>
                          <span className="text-amber-400 font-bold">
                            🚶 Walk {rec.walking_distance_meters || 800}m ({rec.walking_time_minutes || 10} min)
                          </span>
                        </p>

                        {/* AI Insights Quote */}
                        <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800/80 font-mono text-xs text-slate-300 flex items-start gap-2.5">
                          <Cpu className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                          <div>
                            <span className="text-blue-400 font-bold">AI Status: </span>
                            <span>{rec.insights}</span>
                          </div>
                        </div>
                      </div>

                      {/* Middle: Metrics Grid */}
                      <div className="grid grid-cols-3 gap-3 font-mono text-center shrink-0">
                        <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800">
                          <span className="text-[10px] text-slate-500 block uppercase">AVAILABLE BAYS</span>
                          <span
                            className={`text-base font-bold ${
                              isFull ? 'text-rose-400' : 'text-emerald-400'
                            }`}
                          >
                            {rec.predicted_free_slots} / {rec.total_slots}
                          </span>
                          <span className="text-[10px] text-slate-400 block mt-0.5">
                            {isFull ? '0% available' : `${Math.round(rec.free_probability * 100)}% free`}
                          </span>
                        </div>

                        <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800">
                          <span className="text-[10px] text-slate-500 block uppercase">WALK DISTANCE</span>
                          <span className="text-base font-bold text-amber-400">
                            {rec.walking_distance_meters || 800}m
                          </span>
                          <span className="text-[10px] text-amber-500/80 block mt-0.5">
                            ~{rec.walking_time_minutes || 10} mins
                          </span>
                        </div>

                        <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800">
                          <span className="text-[10px] text-slate-500 block uppercase">EST. PRICE</span>
                          <span className="text-base font-bold text-blue-300">
                            ₹{rec.price_quote.toFixed(2)}
                          </span>
                          <span className="text-[10px] text-slate-400 block mt-0.5">
                            ₹{rec.hourly_rate}/hr
                          </span>
                        </div>
                      </div>

                      {/* Right: Actions */}
                      <div className="flex flex-col sm:flex-row lg:flex-col gap-2 shrink-0">
                        {!isFull ? (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleBookSlot(rec);
                            }}
                            className="px-5 py-2.5 rounded-xl bg-blue-500 hover:bg-blue-400 text-slate-950 font-bold text-xs uppercase tracking-wider font-mono shadow-sm transition flex items-center justify-center gap-1.5"
                          >
                            <Car className="w-3.5 h-3.5" />
                            <span>Reserve Bay {rec.recommended_slot_number || ''}</span>
                          </button>
                        ) : (
                          <button
                            disabled
                            className="px-5 py-2.5 rounded-xl bg-rose-950/60 border border-rose-800 text-rose-400 text-xs font-mono font-bold cursor-not-allowed uppercase"
                          >
                            Lot Full (0 Bays)
                          </button>
                        )}

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleViewLiveMap(rec.lot_id);
                          }}
                          className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-slate-300 text-xs font-mono transition flex items-center justify-center gap-1.5"
                        >
                          <span>View Live Grid</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
