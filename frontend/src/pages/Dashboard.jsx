import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  Car, 
  MapPin, 
  Clock, 
  Layers, 
  TrendingUp, 
  CalendarCheck, 
  ArrowRight, 
  Radio, 
  Cpu,
  ShieldCheck,
  CheckCircle2,
  Sparkles,
  Navigation,
  Compass
} from 'lucide-react';
import { parkingApi } from '../api/parkingApi';
import { bookingApi } from '../api/bookingApi';
import { AIAvailabilityCard } from '../components/AIAvailabilityCard';
import { BookingCard } from '../components/BookingCard';
import { LoadingState } from '../components/LoadingState';
import { ErrorState } from '../components/ErrorState';
import { useAuth } from '../hooks/useAuth';
import { parseApiError } from '../utils/errors';

export function Dashboard() {
  const { user, isAdmin } = useAuth();
  const [lots, setLots] = useState([]);
  const [upcomingBooking, setUpcomingBooking] = useState(null);
  const [lotSlotCounts, setLotSlotCounts] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadDashboardData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [lotsData, bookingsData] = await Promise.all([
        parkingApi.getLots(),
        bookingApi.getMyBookings().catch(() => []),
      ]);

      setLots(lotsData);

      // Find first active booking
      const active = bookingsData.find((b) => b.status === 'active' || b.status === 'overstay');
      setUpcomingBooking(active || null);

      // Fetch slot counts for lots to compute real available/occupied
      const counts = {};
      await Promise.all(
        lotsData.map(async (lot) => {
          try {
            const slots = await parkingApi.getLotSlots(lot.id);
            const free = slots.filter((s) => s.status === 'free' || s.status === 'vacant').length;
            const occupied = slots.filter((s) => s.status === 'occupied').length;
            const reserved = slots.filter((s) => s.status === 'reserved').length;
            counts[lot.id] = { total: slots.length, free, occupied, reserved };
          } catch {
            counts[lot.id] = { total: lot.total_slots, free: 0, occupied: 0, reserved: 0 };
          }
        })
      );
      setLotSlotCounts(counts);
    } catch (err) {
      setError(parseApiError(err));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  if (isLoading) {
    return <LoadingState message="Connecting to ParkSense backend..." subtext="Syncing parking lots and active reservations" />;
  }

  if (error) {
    return <ErrorState error={error} onRetry={loadDashboardData} />;
  }

  const totalCapacity = lots.reduce((acc, l) => acc + l.total_slots, 0);
  const totalFree = Object.values(lotSlotCounts).reduce((acc, c) => acc + c.free, 0);
  const totalOccupied = Object.values(lotSlotCounts).reduce((acc, c) => acc + c.occupied, 0);
  const totalReserved = Object.values(lotSlotCounts).reduce((acc, c) => acc + c.reserved, 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Welcome Banner */}
      <div className="glass-panel rounded-3xl p-6 md:p-8 border border-blue-500/30 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <span className="text-xs font-mono text-blue-400 uppercase tracking-widest flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-blue-400 shadow-sm" />
            Driver Command Center
          </span>
          <h1 className="text-2xl md:text-3xl font-extrabold text-white mt-1">
            Welcome back, {user?.name || 'Driver'}
          </h1>
          <p className="text-xs text-slate-400 font-mono mt-1">
            Real-time computer vision parking intelligence and reservations.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/parking"
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-400 hover:to-blue-500 text-slate-950 font-bold text-xs uppercase tracking-wider shadow-sm transition flex items-center gap-2"
          >
            <span>Live Parking Map</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            to="/my-bookings"
            className="px-4 py-2.5 rounded-xl glass-panel hover:bg-slate-900 border border-slate-700/80 text-xs font-mono text-slate-300 transition"
          >
            My Reservations
          </Link>
        </div>
      </div>

      {/* Real-time System Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 font-mono">
        <div className="glass-panel rounded-2xl p-4 border border-slate-800">
          <span className="text-[10px] text-slate-500 block uppercase">TOTAL NETWORK SLOTS</span>
          <div className="text-2xl font-bold text-slate-100 mt-1">{totalCapacity}</div>
          <span className="text-[10px] text-slate-400 mt-1 block">Across {lots.length} lots</span>
        </div>

        <div className="glass-panel rounded-2xl p-4 border border-emerald-500/30 bg-emerald-950/10">
          <span className="text-[10px] text-emerald-400 block uppercase font-bold">AVAILABLE NOW</span>
          <div className="text-2xl font-bold text-emerald-400 mt-1">{totalFree}</div>
          <span className="text-[10px] text-emerald-500/80 mt-1 block">Ready for booking</span>
        </div>

        <div className="glass-panel rounded-2xl p-4 border border-rose-500/30 bg-rose-950/10">
          <span className="text-[10px] text-rose-400 block uppercase font-bold">OCCUPIED (YOLO)</span>
          <div className="text-2xl font-bold text-rose-400 mt-1">{totalOccupied}</div>
          <span className="text-[10px] text-rose-500/80 mt-1 block">Cars detected in bays</span>
        </div>

        <div className="glass-panel rounded-2xl p-4 border border-amber-500/30 bg-amber-950/10">
          <span className="text-[10px] text-amber-400 block uppercase font-bold">RESERVED SPACES</span>
          <div className="text-2xl font-bold text-amber-400 mt-1">{totalReserved}</div>
          <span className="text-[10px] text-amber-500/80 mt-1 block">Active driver bookings</span>
        </div>
      </div>

      {/* Active Booking Banner (if any) */}
      {upcomingBooking && (
        <div className="space-y-2">
          <h3 className="text-xs font-mono uppercase tracking-widest text-blue-400 flex items-center gap-2">
            <Radio className="w-3.5 h-3.5 " /> Active Parking Pass
          </h3>
          <BookingCard booking={upcomingBooking} onUpdate={loadDashboardData} />
        </div>
      )}

      {/* AI Travel & Destination Assistant Banner (Customers only) */}
      {!isAdmin && (
        <div className="glass-panel rounded-3xl p-6 border border-blue-500/40 bg-gradient-to-r from-slate-950 via-slate-900 to-blue-950/30 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-blue-950 text-blue-400 border border-blue-800 text-[10px] font-mono font-bold uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-3 h-3 " /> AI Route Navigator
              </span>
              <span className="text-xs font-mono text-amber-400 font-semibold">
                Live ETA Vacancy Prediction
              </span>
            </div>
            <h2 className="text-xl font-bold text-white">
              Travelling to a Destination? Let AI find and reserve your parking slot!
            </h2>
            <p className="text-xs text-slate-400 font-mono max-w-2xl">
              Select where you are heading. ParkSense AI calculates your travel time, predicts slot vacancies at your exact arrival hour, and suggests the optimal parking bay before you leave.
            </p>
            <div className="flex items-center gap-2 flex-wrap pt-1 font-mono text-[11px]">
              <span className="text-slate-500">Popular:</span>
              {['Kapaleeshwarar Temple', 'Nungambakkam', 'Chennai Central', 'West Tambaram', 'Airport', 'Kilpauk', 'Guindy'].map((city) => (
                <Link
                  key={city}
                  to={`/trip-planner?dest=${encodeURIComponent(city)}`}
                  className="px-2.5 py-1 rounded-lg bg-slate-900/80 hover:bg-blue-950/60 text-slate-300 hover:text-blue-300 border border-slate-800 hover:border-blue-500/40 transition"
                >
                  {city}
                </Link>
              ))}
            </div>
          </div>

          <Link
            to="/trip-planner"
            className="shrink-0 px-6 py-3.5 rounded-2xl bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-400 hover:to-blue-500 text-slate-950 font-bold text-xs uppercase tracking-wider font-mono shadow-sm transition flex items-center gap-2.5"
          >
            <Navigation className="w-4 h-4" />
            <span>Launch AI Trip Assistant</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      )}

      {/* Main Grid: Lots List & AI Forecast */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left 2 Cols: Parking Lots */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Layers className="w-4 h-4 text-blue-400" />
              Available Parking Locations
            </h3>
            <span className="text-xs font-mono text-slate-500">{lots.length} active lots</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {lots.map((lot) => {
              const counts = lotSlotCounts[lot.id] || { total: lot.total_slots, free: 0, occupied: 0 };
              return (
                <div
                  key={lot.id}
                  className="glass-panel rounded-2xl p-5 border border-slate-800 hover:border-blue-500/40 transition flex flex-col justify-between group"
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-mono text-blue-400 bg-blue-950/60 px-2 py-0.5 rounded border border-blue-800/40">
                        Lot #{lot.id}
                      </span>
                      <span className="text-xs font-mono text-emerald-400 font-bold">
                        ₹{lot.base_price}/hr
                      </span>
                    </div>

                    <h4 className="text-lg font-bold text-white group-hover:text-blue-300 transition">
                      {lot.name}
                    </h4>
                    {lot.location && (
                      <p className="text-xs text-slate-400 flex items-center gap-1 mt-1 font-mono">
                        <MapPin className="w-3 h-3 text-slate-500" />
                        {lot.location}
                      </p>
                    )}

                    <div className="mt-4 pt-3 border-t border-slate-800/80 grid grid-cols-3 gap-2 font-mono text-center text-xs">
                      <div className="p-2 rounded-lg bg-slate-900/60 border border-slate-800">
                        <span className="text-[10px] text-slate-500 block">TOTAL</span>
                        <span className="font-bold text-slate-200">{counts.total}</span>
                      </div>
                      <div className="p-2 rounded-lg bg-emerald-950/30 border border-emerald-800/40">
                        <span className="text-[10px] text-emerald-500 block">FREE</span>
                        <span className="font-bold text-emerald-400">{counts.free}</span>
                      </div>
                      <div className="p-2 rounded-lg bg-rose-950/30 border border-rose-800/40">
                        <span className="text-[10px] text-rose-500 block">OCCUPIED</span>
                        <span className="font-bold text-rose-400">{counts.occupied}</span>
                      </div>
                    </div>
                  </div>

                  <Link
                    to={`/parking?lot_id=${lot.id}`}
                    className="mt-4 w-full py-2.5 rounded-xl bg-slate-900 hover:bg-blue-500/10 hover:border-blue-500/40 border border-slate-800 text-xs font-mono font-semibold text-blue-400 flex items-center justify-center gap-1.5 transition"
                  >
                    <span>View Live Map & Reserve</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Col: AI Availability Card */}
        <div className="space-y-4">
          <AIAvailabilityCard lots={lots} defaultLotId={lots[0]?.id} />
        </div>
      </div>
    </div>
  );
}
