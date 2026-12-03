import React, { useState, useEffect, useCallback } from 'react';
import {
  CalendarCheck, ShieldAlert, ArrowRightLeft, Clock,
  AlertTriangle, RefreshCw, User, MapPin, DollarSign,
  CheckCircle, XCircle, Car
} from 'lucide-react';
import { parkingApi } from '../../api/parkingApi';
import { adminApi } from '../../api/adminApi';
import { LoadingState } from '../../components/LoadingState';
import { ErrorState } from '../../components/ErrorState';
import { StatusBadge } from '../../components/StatusBadge';
import { parseApiError } from '../../utils/errors';
import { formatDateTime } from '../../utils/date';

const STATUS_COLOR = {
  active:    'text-blue-700 bg-blue-50 border-blue-200',
  completed: 'text-emerald-700 bg-emerald-50 border-emerald-200',
  cancelled: 'text-slate-500 bg-slate-100 border-slate-200',
  overstay:  'text-rose-700 bg-rose-50 border-rose-200',
};

export function AdminBookings() {
  const [tab, setTab] = useState('bookings'); // 'bookings' | 'alerts'
  const [lots, setLots] = useState([]);
  const [selectedLotId, setSelectedLotId] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');

  // All bookings state
  const [bookings, setBookings] = useState([]);
  const [bookingsLoading, setBookingsLoading] = useState(false);
  const [bookingsError, setBookingsError] = useState(null);

  // Alerts state
  const [alerts, setAlerts] = useState(null);
  const [alertsLoading, setAlertsLoading] = useState(false);
  const [alertsError, setAlertsError] = useState(null);

  // Load lots on mount
  useEffect(() => {
    async function loadLots() {
      try {
        const data = await parkingApi.getLots();
        setLots(data);
      } catch (err) {
        console.error('Error fetching lots:', err);
      }
    }
    loadLots();
  }, []);

  // Fetch all bookings
  const fetchBookings = useCallback(async () => {
    setBookingsLoading(true);
    setBookingsError(null);
    try {
      const data = await adminApi.getAllBookings(selectedLotId || null);
      setBookings(data);
    } catch (err) {
      setBookingsError(parseApiError(err));
    } finally {
      setBookingsLoading(false);
    }
  }, [selectedLotId]);

  // Fetch alerts
  const fetchAlerts = useCallback(async () => {
    if (!selectedLotId) return;
    setAlertsLoading(true);
    setAlertsError(null);
    try {
      const data = await adminApi.getAlerts(selectedLotId);
      setAlerts(data);
    } catch (err) {
      setAlertsError(parseApiError(err));
    } finally {
      setAlertsLoading(false);
    }
  }, [selectedLotId]);

  useEffect(() => {
    if (tab === 'bookings') fetchBookings();
    else fetchAlerts();
  }, [tab, selectedLotId, fetchBookings, fetchAlerts]);

  // Filter bookings by status
  const filtered = filterStatus === 'all'
    ? bookings
    : bookings.filter((b) => b.status === filterStatus);

  const stats = {
    total: bookings.length,
    active: bookings.filter((b) => b.status === 'active').length,
    completed: bookings.filter((b) => b.status === 'completed').length,
    cancelled: bookings.filter((b) => b.status === 'cancelled').length,
    overstay: bookings.filter((b) => b.status === 'overstay').length,
    revenue: bookings
      .filter((b) => b.status !== 'cancelled')
      .reduce((s, b) => s + (b.price || 0), 0),
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-[0_4px_25px_rgba(0,0,0,0.03)] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-blue-600 uppercase tracking-widest flex items-center gap-2">
            <CalendarCheck className="w-4 h-4 text-blue-600" /> Booking Management
          </span>
          <h1 className="text-2xl font-extrabold text-slate-900 mt-1">All Customer Bookings</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time view of every booking made across all parking lots.
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          {/* Lot Filter */}
          <select
            value={selectedLotId}
            onChange={(e) => setSelectedLotId(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-800 font-semibold focus:outline-none focus:border-blue-500 transition"
          >
            <option value="">All Lots</option>
            {lots.map((lot) => (
              <option key={lot.id} value={lot.id}>
                {lot.name}
              </option>
            ))}
          </select>

          {/* Refresh */}
          <button
            onClick={tab === 'bookings' ? fetchBookings : fetchAlerts}
            className="p-2 rounded-xl border border-slate-200 hover:border-blue-500 text-slate-500 hover:text-blue-600 bg-slate-50 transition"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Stats Row (bookings tab only) */}
      {tab === 'bookings' && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-xs">
          {[
            { label: 'TOTAL', value: stats.total, color: 'text-slate-900' },
            { label: 'ACTIVE', value: stats.active, color: 'text-blue-600' },
            { label: 'COMPLETED', value: stats.completed, color: 'text-emerald-600' },
            { label: 'OVERSTAY', value: stats.overstay, color: 'text-rose-600' },
            { label: 'REVENUE', value: `₹${stats.revenue.toFixed(2)}`, color: 'text-amber-600' },
          ].map((s) => (
            <div key={s.label} className="bg-white rounded-2xl p-4 border border-slate-100 shadow-[0_2px_15px_rgba(0,0,0,0.02)] text-center">
              <div className="text-[10px] text-slate-600 font-bold uppercase tracking-wider">{s.label}</div>
              <div className={`text-xl font-extrabold mt-1 ${s.color}`}>{s.value}</div>
            </div>
          ))}
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1.5 p-1 bg-slate-100 rounded-2xl border border-slate-200/60 w-fit text-xs font-semibold">
        <button
          onClick={() => setTab('bookings')}
          className={`px-4 py-2 rounded-xl transition ${
            tab === 'bookings'
              ? 'bg-white text-blue-700 shadow-sm font-bold'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <CalendarCheck className="w-3.5 h-3.5 inline mr-1.5" />
          All Bookings
        </button>
        <button
          onClick={() => setTab('alerts')}
          className={`px-4 py-2 rounded-xl transition ${
            tab === 'alerts'
              ? 'bg-blue-100 text-blue-800 font-bold shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <ShieldAlert className="w-3.5 h-3.5 inline mr-1.5" />
          Alerts & Conflicts
        </button>
      </div>

      {/* ── ALL BOOKINGS TAB ── */}
      {tab === 'bookings' && (
        <div className="space-y-4">
          {/* Status filter pills */}
          <div className="flex gap-2 flex-wrap text-[11px] font-semibold">
            {['all', 'active', 'completed', 'cancelled', 'overstay'].map((s) => (
              <button
                key={s}
                onClick={() => setFilterStatus(s)}
                className={`px-3.5 py-1.5 rounded-full border transition capitalize ${
                  filterStatus === s
                    ? 'bg-blue-600 border-blue-600 text-white font-bold shadow-sm'
                    : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                }`}
              >
                {s === 'all' ? `All (${stats.total})` : s}
              </button>
            ))}
          </div>

          {bookingsLoading ? (
            <LoadingState message="Loading all bookings..." />
          ) : bookingsError ? (
            bookingsError === 'Admin only' ? (
              <div role="alert" className="bg-white rounded-2xl p-8 border border-amber-200 text-center">
                <ShieldAlert className="w-8 h-8 mx-auto mb-3 text-amber-600" />
                <h2 className="text-sm font-extrabold text-slate-900">Admin account required</h2>
                <p className="text-xs text-slate-600 mt-2">
                  All-customer bookings are restricted to admin accounts. Sign in with an admin account to view them; customers can view their own bookings under My Bookings.
                </p>
                <button
                  type="button"
                  onClick={fetchBookings}
                  className="mt-4 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
                >
                  Retry
                </button>
              </div>
            ) : (
              <ErrorState error={bookingsError} onRetry={fetchBookings} />
            )
          ) : filtered.length === 0 ? (
            <div className="bg-white rounded-2xl p-12 border border-slate-100 text-center text-slate-500 text-xs">
              <CalendarCheck className="w-8 h-8 mx-auto mb-3 opacity-30 text-slate-600" />
              <p>No {filterStatus !== 'all' ? filterStatus : ''} bookings found.</p>
              {filterStatus === 'all' && <p className="mt-1 text-[11px]">Customers haven't booked any slots yet.</p>}
            </div>
          ) : (
            <div className="space-y-3">
              {filtered.map((b) => (
                <div
                  key={b.booking_id}
                  className="bg-white rounded-2xl p-5 border border-slate-100 shadow-[0_2px_15px_rgba(0,0,0,0.02)] text-xs transition hover:shadow-md"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    {/* Left: booking info */}
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-3">
                        <span className="text-slate-900 font-extrabold text-sm">
                          Booking #{b.booking_id}
                        </span>
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${STATUS_COLOR[b.status] || 'border-slate-200 text-slate-600'}`}>
                          {b.status}
                        </span>
                        {b.reassigned_from && (
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border border-amber-200 text-amber-800 bg-amber-50">
                            Reassigned
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-4 text-slate-600">
                        <span className="flex items-center gap-1.5 font-medium">
                          <User className="w-3.5 h-3.5 text-blue-600" />
                          <strong className="text-slate-800">{b.user_name}</strong>
                          <span className="text-slate-600 ml-0.5">({b.user_email})</span>
                        </span>
                      </div>

                      <div className="flex items-center gap-4 text-slate-600">
                        <span className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-blue-600" />
                          <span className="font-semibold text-slate-700">{b.lot_name}</span>
                        </span>
                        <span className="flex items-center gap-1.5">
                          <Car className="w-3.5 h-3.5 text-blue-600" />
                          Slot <span className="text-blue-700 font-bold bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200">{b.slot_number}</span>
                        </span>
                      </div>
                    </div>

                    {/* Right: time + price */}
                    <div className="text-right space-y-1 shrink-0">
                      <div className="text-slate-900 font-extrabold text-sm flex items-center gap-1 justify-end">
                        <DollarSign className="w-3.5 h-3.5 text-emerald-600" />
                        ₹{(b.price || 0).toFixed(2)}
                      </div>
                      <div className="text-slate-600 text-[11px] font-medium space-y-0.5">
                        <div>Start: {formatDateTime(b.start_time)}</div>
                        <div>End:&nbsp;&nbsp;{formatDateTime(b.end_time)}</div>
                        {b.arrived_at && (
                          <div className="text-emerald-700 font-bold">
                            Arrived: {formatDateTime(b.arrived_at)}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── ALERTS TAB ── */}
      {tab === 'alerts' && (
        alertsLoading ? (
          <LoadingState message="Polling active facility alerts..." />
        ) : alertsError ? (
          <ErrorState error={alertsError} onRetry={fetchAlerts} />
        ) : !selectedLotId ? (
          <div className="glass-panel rounded-2xl p-12 border border-slate-200 text-center text-slate-600 text-sm">
            <ShieldAlert className="w-8 h-8 mx-auto mb-3 opacity-30" />
            <p>Select a specific lot to view alerts.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 font-mono text-xs">
            {/* Overstays */}
            <div className="glass-panel rounded-2xl p-5 border border-rose-200 space-y-3">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200 text-rose-700 font-bold uppercase">
                <span className="flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4" /> Overstay Violations
                </span>
                <span className="px-2 py-0.5 rounded-full bg-rose-50 text-[10px] border border-rose-200">
                  {alerts?.overstays?.length || 0}
                </span>
              </div>
              {alerts?.overstays?.length === 0 ? (
                <p className="text-slate-500 py-6 text-center text-[11px]">No active overstays</p>
              ) : (
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {alerts?.overstays?.map((o) => (
                    <div key={o.booking_id} className="p-3 rounded-xl bg-rose-50 border border-rose-200 space-y-1">
                      <div className="flex justify-between font-bold text-rose-800">
                        <span>Booking #{o.booking_id}</span>
                        <span>Slot {o.slot_number}</span>
                      </div>
                      <div className="text-xs text-slate-600">Driver: {o.user}</div>
                      <div className="text-xs text-rose-700 font-bold">
                        +{o.minutes_over} minutes past booked end time
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Reassigned */}
            <div className="glass-panel rounded-2xl p-5 border border-amber-200 space-y-3">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200 text-amber-700 font-bold uppercase">
                <span className="flex items-center gap-1.5">
                  <ArrowRightLeft className="w-4 h-4" /> Auto-Reassigned
                </span>
                <span className="px-2 py-0.5 rounded-full bg-amber-50 text-[10px] border border-amber-200">
                  {alerts?.reassigned?.length || 0}
                </span>
              </div>
              {alerts?.reassigned?.length === 0 ? (
                <p className="text-slate-500 py-6 text-center text-[11px]">No reassignments active</p>
              ) : (
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {alerts?.reassigned?.map((r) => (
                    <div key={r.booking_id} className="p-3 rounded-xl bg-amber-50 border border-amber-200 space-y-1">
                      <div className="flex justify-between font-bold text-amber-800">
                        <span>Booking #{r.booking_id}</span>
                        <span>Slot {r.slot_number}</span>
                      </div>
                      <div className="text-xs text-slate-600">Driver: {r.user}</div>
                      <div className="text-xs text-amber-700">
                        Auto-moved from Slot {r.from_slot}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* No-Shows */}
            <div className="glass-panel rounded-2xl p-5 border border-slate-200 space-y-3">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200 text-slate-700 font-bold uppercase">
                <span className="flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-blue-700" /> Possible No-Shows
                </span>
                <span className="px-2 py-0.5 rounded-full bg-slate-100 text-[10px] border border-slate-200">
                  {alerts?.possible_no_shows?.length || 0}
                </span>
              </div>
              {alerts?.possible_no_shows?.length === 0 ? (
                <p className="text-slate-500 py-6 text-center text-[11px]">No pending no-shows</p>
              ) : (
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {alerts?.possible_no_shows?.map((ns) => (
                    <div key={ns.booking_id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                      <div className="flex justify-between font-bold text-slate-800">
                        <span>Booking #{ns.booking_id}</span>
                        <span>Slot {ns.slot_number}</span>
                      </div>
                      <div className="text-xs text-slate-600">Driver: {ns.user}</div>
                      <div className="text-[10px] text-slate-500">
                        Start: {formatDateTime(ns.start_time)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )
      )}
    </div>
  );
}
