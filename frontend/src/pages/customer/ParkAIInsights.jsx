import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  CircleDollarSign,
  Clock3,
  Footprints,
  MapPin,
  Navigation,
  RefreshCw,
} from 'lucide-react';
import { parkingApi } from '../../api/parkingApi';
import { predictionApi } from '../../api/predictionApi';
import { parseApiError } from '../../utils/errors';

const formatRate = (rate) => `₹${rate.toLocaleString('en-IN', { maximumFractionDigits: 0 })}/hr`;

const heatCellClass = (occupancy) => {
  if (occupancy === null) return 'bg-slate-100 text-slate-500';
  if (occupancy <= 25) return 'bg-blue-50 text-blue-800';
  if (occupancy <= 50) return 'bg-blue-100 text-blue-900';
  if (occupancy <= 75) return 'bg-blue-300 text-blue-950';
  return 'bg-blue-700 text-white';
};

export function ParkAIInsights() {
  const [facilities, setFacilities] = useState([]);
  const [hourlyOccupancy, setHourlyOccupancy] = useState([]);
  const [history, setHistory] = useState({ real_samples: 0, simulated_samples: 0 });
  const [days, setDays] = useState(14);
  const [selectedLotId, setSelectedLotId] = useState('');
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [destination, setDestination] = useState('Chennai Central');
  const [arrivalTime, setArrivalTime] = useState('6:30 PM');
  const [walkingOptions, setWalkingOptions] = useState([]);
  const [walkingError, setWalkingError] = useState(null);
  const [isWalkingLoading, setIsWalkingLoading] = useState(false);
  const hasLoaded = useRef(false);
  const walkingRequestId = useRef(0);

  useEffect(() => {
    let cancelled = false;

    async function loadInsights() {
      if (hasLoaded.current) setIsRefreshing(true);
      else setIsLoading(true);
      setError(null);

      try {
        const insights = await parkingApi.getInsights(days, selectedLotId || null);

        if (cancelled) return;
        setFacilities(insights.locations.map((location) => ({
          id: location.id,
          name: location.name,
          location: location.location,
          hourlyRate: Number(location.hourly_rate) || 0,
          total: location.total,
          available: location.available,
          reserved: location.reserved,
          occupied: location.occupied,
          unknown: location.unknown,
          utilization: location.utilization_percent,
        })));
        setHourlyOccupancy(insights.hourly_occupancy);
        setHistory(insights.history);
        setLastUpdated(new Date());
      } catch (requestError) {
        if (!cancelled) setError(parseApiError(requestError));
      } finally {
        if (!cancelled) {
          setIsLoading(false);
          setIsRefreshing(false);
          hasLoaded.current = true;
        }
      }
    }

    loadInsights();
    return () => {
      cancelled = true;
    };
  }, [days, refreshKey, selectedLotId]);

  const searchWalkingOptions = async (event) => {
    event?.preventDefault();
    const requestId = ++walkingRequestId.current;
    setWalkingError(null);
    setIsWalkingLoading(true);
    try {
      const result = await predictionApi.planTrip({
        destination: destination.trim(),
        arrival_time: arrivalTime,
      });
      if (requestId === walkingRequestId.current) {
        setWalkingOptions(Array.isArray(result.recommendations) ? result.recommendations : []);
      }
    } catch (requestError) {
      if (requestId === walkingRequestId.current) {
        setWalkingError(parseApiError(requestError));
        setWalkingOptions([]);
      }
    } finally {
      if (requestId === walkingRequestId.current) setIsWalkingLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    const requestId = ++walkingRequestId.current;

    async function loadDefaultWalkingOptions() {
      setIsWalkingLoading(true);
      try {
        const result = await predictionApi.planTrip({
          destination: 'Chennai Central',
          arrival_time: '6:30 PM',
        });
        if (!cancelled && requestId === walkingRequestId.current) {
          setWalkingOptions(Array.isArray(result.recommendations) ? result.recommendations : []);
        }
      } catch (requestError) {
        if (!cancelled && requestId === walkingRequestId.current) {
          setWalkingError(parseApiError(requestError));
        }
      } finally {
        if (!cancelled && requestId === walkingRequestId.current) setIsWalkingLoading(false);
      }
    }

    loadDefaultWalkingOptions();
    return () => {
      cancelled = true;
      walkingRequestId.current += 1;
    };
  }, []);

  const totals = useMemo(() => facilities.reduce((result, facility) => ({
    available: result.available + facility.available,
    rateTotal: result.rateTotal + facility.hourlyRate,
  }), {
    available: 0,
    rateTotal: 0,
  }), [facilities]);

  const lowestRate = [...facilities]
    .filter((facility) => facility.hourlyRate > 0)
    .sort((a, b) => a.hourlyRate - b.hourlyRate)[0];
  const nearestWalkingOptions = [...walkingOptions]
    .sort((a, b) => (a.walking_distance_meters ?? Infinity) - (b.walking_distance_meters ?? Infinity))
    .slice(0, 3);
  const sampledHours = hourlyOccupancy.filter((hour) => hour.sample_count > 0);
  const peakHour = [...sampledHours].sort((a, b) => b.occupancy_percent - a.occupancy_percent)[0];
  const quietestHour = [...sampledHours].sort((a, b) => a.occupancy_percent - b.occupancy_percent)[0];

  return (
    <div className="max-w-7xl mx-auto space-y-5 text-slate-800">
      <header className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-blue-700">
            <Activity className="w-4 h-4" />
            Parking trends
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
            Parking insights
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Find quieter times and compare nearby parking options.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-500">
            {lastUpdated ? `Updated ${lastUpdated.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}` : 'Live lot data'}
          </span>
          <button
            type="button"
            onClick={() => setRefreshKey((key) => key + 1)}
            disabled={isLoading || isRefreshing}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </header>

      {error && (
        <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          Could not refresh parking data: {error}
          {facilities.length === 0 && (
            <button
              type="button"
              onClick={() => setRefreshKey((key) => key + 1)}
              className="ml-3 font-bold underline"
            >
              Try again
            </button>
          )}
        </div>
      )}

      <section aria-label="Insight filters" className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-2xl">
        <label className="text-xs font-semibold text-slate-600">
          Time range
          <select
            value={days}
            onChange={(event) => setDays(Number(event.target.value))}
            className="mt-1 block w-full min-w-40 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800"
          >
            <option value={7}>Last 7 days</option>
            <option value={14}>Last 14 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
          </select>
        </label>
        <label className="text-xs font-semibold text-slate-600">
          Parking area
          <select
            value={selectedLotId}
            onChange={(event) => setSelectedLotId(event.target.value)}
            className="mt-1 block w-full min-w-56 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800"
          >
            <option value="">All locations</option>
            {facilities.map((facility) => (
              <option key={facility.id} value={facility.id}>{facility.name}</option>
            ))}
          </select>
        </label>
      </section>

      {isLoading ? (
        <div className="bg-white rounded-2xl border border-slate-100 p-12 text-center text-sm text-slate-500">
          Loading live parking data…
        </div>
      ) : facilities.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-100 p-12 text-center text-sm text-slate-500">
          No parking lots are available yet.
        </div>
      ) : (
        <>
          <section aria-label="Useful parking insights" className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              {
                label: 'Spaces available now',
                value: totals.available,
                detail: selectedLotId ? 'At the selected location' : 'Across the listed locations',
                icon: MapPin,
                color: 'text-blue-700',
              },
              {
                label: 'Quietest usual time',
                value: quietestHour ? `${String(quietestHour.hour).padStart(2, '0')}:00` : 'Not enough data',
                detail: quietestHour ? `${quietestHour.occupancy_percent}% typically occupied` : 'Check back when trends are available',
                icon: Clock3,
                color: 'text-slate-800',
              },
              {
                label: 'Lowest hourly rate',
                value: lowestRate ? formatRate(lowestRate.hourlyRate) : 'Rate unavailable',
                detail: lowestRate?.name || 'No listed prices',
                icon: CircleDollarSign,
                color: 'text-emerald-700',
              },
            ].map((stat) => {
              const Icon = stat.icon;
              return (
                <article key={stat.label} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-500">{stat.label}</span>
                    <Icon className={`w-4 h-4 ${stat.color}`} />
                  </div>
                  <p className={`mt-2 text-2xl font-extrabold ${stat.color}`}>{stat.value}</p>
                  <p className="mt-1 text-xs text-slate-500">{stat.detail}</p>
                </article>
              );
            })}
          </section>

          <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">Occupancy by hour</h2>
                <p className="text-xs text-slate-500 mt-1">
                  {selectedLotId
                    ? `Hourly average for ${facilities.find((facility) => String(facility.id) === selectedLotId)?.name || 'selected location'} over the last ${days} days.`
                    : `Hourly average across all locations over the last ${days} days.`}
                </p>
              </div>
              <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-800">
                Typical pattern · last {days} days
              </span>
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 xl:grid-cols-12 gap-2">
              {hourlyOccupancy.map((hour) => (
                <div
                  key={hour.hour}
                  aria-label={`${String(hour.hour).padStart(2, '0')}:00, ${hour.occupancy_percent === null ? 'no data' : `${hour.occupancy_percent}% typically occupied`}`}
                  title={`${String(hour.hour).padStart(2, '0')}:00 · ${hour.occupancy_percent === null ? 'No data' : `${hour.occupancy_percent}% typically occupied`}`}
                  className={`min-h-[72px] rounded-xl px-2 py-3 text-center ${heatCellClass(hour.occupancy_percent)}`}
                >
                  <p className="text-xs font-semibold">{String(hour.hour).padStart(2, '0')}:00</p>
                  <p className="mt-1 text-base font-extrabold">
                    {hour.occupancy_percent === null ? '—' : `${hour.occupancy_percent}%`}
                  </p>
                </div>
              ))}
            </div>
            {peakHour && (
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <p className="rounded-xl bg-blue-50 p-3 text-sm text-blue-900">
                  Peak hour: <strong>{String(peakHour.hour).padStart(2, '0')}:00</strong>
                  {' '}· {peakHour.occupancy_percent}% typically occupied
                </p>
                <p className="rounded-xl bg-slate-50 p-3 text-sm text-slate-700">
                  Quietest hour: <strong>{String(quietestHour.hour).padStart(2, '0')}:00</strong>
                  {' '}· {quietestHour.occupancy_percent}% typically occupied
                </p>
              </div>
            )}
            {history.real_samples === 0 && history.simulated_samples > 0 && (
              <p className="mt-3 rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-800">
                Demo trend data; actual parking availability may differ.
              </p>
            )}
            {history.real_samples === 0 && history.simulated_samples === 0 && (
              <p className="mt-3 text-sm text-slate-500">
                No occupancy history is available for this period yet.
              </p>
            )}
          </section>

          <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
            <div className="mb-4">
              <div className="flex items-center gap-2 text-blue-700">
                <Footprints className="w-4 h-4" />
                <h2 className="text-base font-bold text-slate-900">Nearby parking by walking distance</h2>
              </div>
              <p className="text-sm text-slate-500 mt-1">
                Compare walking time, predicted spaces, and price. Availability can change, so confirm before booking.
              </p>
            </div>
            <form onSubmit={searchWalkingOptions} className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_auto_auto] gap-3 mb-4">
              <label className="text-xs font-semibold text-slate-600">
                Destination
                <input
                  type="text"
                  value={destination}
                  onChange={(event) => setDestination(event.target.value)}
                  required
                  className="mt-1 block w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800"
                  placeholder="e.g. Chennai Central"
                />
              </label>
              <label className="text-xs font-semibold text-slate-600">
                Arrival time
                <select
                  value={arrivalTime}
                  onChange={(event) => setArrivalTime(event.target.value)}
                  className="mt-1 block w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800"
                >
                  <option>Now</option>
                  <option>10:00 AM</option>
                  <option>12:00 PM</option>
                  <option>3:00 PM</option>
                  <option>6:30 PM</option>
                  <option>8:00 PM</option>
                </select>
              </label>
              <button
                type="submit"
                disabled={isWalkingLoading}
                className="self-end inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
              >
                <Navigation className="w-4 h-4" />
                {isWalkingLoading ? 'Checking…' : 'Compare routes'}
              </button>
            </form>
            {walkingError && (
              <p role="alert" className="mb-3 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
                Could not load walking comparisons: {walkingError}
              </p>
            )}
            {nearestWalkingOptions.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {nearestWalkingOptions.map((option) => (
                  <article key={`${option.lot_id}-${option.name}`} className="rounded-2xl border border-slate-200 p-5">
                    <h3 className="font-bold text-slate-900">{option.name}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">{option.location}</p>
                    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs">
                      <span className="inline-flex items-center gap-1 font-semibold text-blue-800">
                        <Footprints className="w-3.5 h-3.5" />
                        {option.walking_distance_meters ?? '—'} m
                        {option.walking_time_minutes != null ? ` · ${option.walking_time_minutes} min` : ''}
                      </span>
                      <span className="font-semibold text-slate-700">
                        {option.predicted_free_slots ?? '—'} predicted free
                      </span>
                      <span className="font-semibold text-slate-700">
                        {option.hourly_rate != null ? formatRate(Number(option.hourly_rate)) : 'Rate unavailable'}
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            ) : !isWalkingLoading && !walkingError ? (
              <p className="rounded-xl bg-slate-50 p-4 text-center text-sm text-slate-500">
                No parking comparisons are available for this destination yet.
              </p>
            ) : null}
          </section>

          <p className="text-center text-xs text-slate-500">
            Parking counts and walking distances are estimates and may change before arrival.
          </p>
        </>
      )}
    </div>
  );
}
