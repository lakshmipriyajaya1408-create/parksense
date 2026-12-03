import React, { useState, useEffect } from 'react';
import { 
  BarChart, 
  Bar, 
  LineChart, 
  Line, 
  PieChart, 
  Pie, 
  Cell, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer 
} from 'recharts';
import { 
  BarChart3, 
  TrendingUp, 
  DollarSign, 
  ArrowRightLeft, 
  Clock, 
  Calendar,
  AlertCircle 
} from 'lucide-react';
import { parkingApi } from '../../api/parkingApi';
import { adminApi } from '../../api/adminApi';
import { LoadingState } from '../../components/LoadingState';
import { ErrorState } from '../../components/ErrorState';
import { parseApiError } from '../../utils/errors';

export function Analytics() {
  const [lots, setLots] = useState([]);
  const [selectedLotId, setSelectedLotId] = useState('');
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function loadLots() {
      try {
        const lotList = await parkingApi.getLots();
        setLots(lotList);
        if (lotList.length > 0) setSelectedLotId(String(lotList[0].id));
      } catch (err) {
        setError(parseApiError(err));
      }
    }
    loadLots();
  }, []);

  useEffect(() => {
    if (!selectedLotId) return;
    async function loadAnalytics() {
      setIsLoading(true);
      setError(null);
      try {
        const res = await adminApi.getAnalytics(selectedLotId);
        setData(res);
      } catch (err) {
        setError(parseApiError(err));
      } finally {
        setIsLoading(false);
      }
    }
    loadAnalytics();
  }, [selectedLotId]);

  const currentLot = lots.find((l) => String(l.id) === String(selectedLotId));

  // Transform hourly occupancy array [0..23] into Recharts data
  const hourlyData = (data?.hourly_occupancy || []).map((val, hour) => ({
    hour: `${hour}:00`,
    occupancyPct: val !== null ? Math.round(val * 100) : null,
  }));

  // Slots Pie Data
  const slotPieData = data?.slots
    ? [
        { name: 'Vacant', value: data.slots.vacant, color: '#10b981' },
        { name: 'Occupied', value: data.slots.occupied, color: '#ef4444' },
        { name: 'Unknown', value: data.slots.unknown, color: '#6b7280' },
      ].filter((d) => d.value > 0)
    : [];

  // Booking Status Pie Data
  const bookingPieData = data?.bookings?.by_status
    ? Object.entries(data.bookings.by_status).map(([st, count]) => ({
        name: st.toUpperCase(),
        value: count,
        color:
          st === 'active'
            ? '#3b82f6'
            : st === 'completed'
            ? '#10b981'
            : st === 'overstay'
            ? '#ef4444'
            : '#f59e0b',
      }))
    : [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-[0_4px_25px_rgba(0,0,0,0.03)] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-blue-600 uppercase tracking-widest flex items-center gap-2">
            <BarChart3 className="w-4 h-4" /> Telemetry & Operations Analytics
          </span>
          <h1 className="text-2xl font-extrabold text-slate-900 mt-1">Facility Analytics & Reporting</h1>
          <p className="text-sm text-slate-500 mt-1">
            Real occupancy logs, booking distributions, and automated rule telemetry.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <label className="text-xs font-semibold text-slate-500">LOT:</label>
          <select
            value={selectedLotId}
            onChange={(e) => setSelectedLotId(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-sm text-slate-800 font-semibold focus:outline-none focus:border-blue-500"
          >
            {lots.map((lot) => (
              <option key={lot.id} value={lot.id}>
                {lot.name} (Lot #{lot.id})
              </option>
            ))}
          </select>
        </div>
      </div>

      {isLoading ? (
        <LoadingState message="Aggregating occupancy logs and booking revenue..." />
      ) : error ? (
        <ErrorState error={error} onRetry={() => setSelectedLotId(selectedLotId)} />
      ) : !data ? (
        <div className="bg-white rounded-2xl p-8 border border-slate-100 text-center text-slate-600 text-sm">
          No analytics data available for this lot.
        </div>
      ) : (
        <div className="space-y-6">
          {/* Top KPI Summary */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm">
              <span className="text-[11px] font-semibold text-slate-500 uppercase block">Total bookings</span>
              <div className="text-2xl font-bold text-slate-900 mt-1">{data.bookings?.total ?? 0}</div>
              <span className="text-xs text-blue-700 mt-1 block">
                Active now: {data.bookings?.active_now ?? 0}
              </span>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm">
              <span className="text-[11px] font-semibold text-slate-500 uppercase block">Booked revenue</span>
              <div className="text-2xl font-bold text-emerald-700 mt-1">
                ₹{data.revenue?.booked?.toFixed(2) ?? '0.00'}
              </div>
              <span className="text-xs text-slate-500 mt-1 block">
                Completed: ₹{data.revenue?.completed?.toFixed(2) ?? '0.00'}
              </span>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm">
              <span className="text-[11px] font-semibold text-slate-500 uppercase block">Reassignment events</span>
              <div className="text-2xl font-bold text-amber-700 mt-1">
                {data.bookings?.reassigned ?? 0}
              </div>
              <span className="text-xs text-slate-500 mt-1 block">
                Occupied conflict resolution
              </span>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm">
              <span className="text-[11px] font-semibold text-slate-500 uppercase block">Network slots</span>
              <div className="text-2xl font-bold text-slate-900 mt-1">{data.slots?.total ?? 0}</div>
              <span className="text-xs text-slate-500 mt-1 block">
                {data.slots?.vacant} Free | {data.slots?.occupied} Occupied
              </span>
            </div>
          </div>

          {/* Visualizations Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* 1. Occupancy by Hour (0-23) */}
            <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-blue-600" />
                  Average Occupancy By Hour (0 - 23)
                </h3>
                <span className="text-xs text-slate-500">From logs</span>
              </div>

              {hourlyData.some((d) => d.occupancyPct !== null) ? (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={hourlyData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="hour" stroke="#64748b" fontSize={11} tickLine={false} />
                      <YAxis stroke="#64748b" fontSize={11} unit="%" domain={[0, 100]} />
                      <Tooltip
                        contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '8px', color: '#1e293b' }}
                        labelStyle={{ color: '#334155' }}
                        itemStyle={{ color: '#1d4ed8' }}
                        formatter={(val) => [`${val}%`, 'Occupancy']}
                      />
                      <Line
                        type="monotone"
                        dataKey="occupancyPct"
                        stroke="#2563eb"
                        strokeWidth={2}
                        dot={{ r: 2, fill: '#2563eb' }}
                        name="Avg Occupancy"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-64 flex items-center justify-center text-sm text-slate-500">
                  No hourly occupancy history logged yet for this lot.
                </div>
              )}
            </div>

            {/* 2. Bookings and Revenue Per Day */}
            <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-emerald-600" />
                  Daily Bookings & Revenue
                </h3>
                <span className="text-xs text-slate-500">Last 14 days</span>
              </div>

              {data.bookings_per_day && data.bookings_per_day.length > 0 ? (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.bookings_per_day}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="date" stroke="#64748b" fontSize={11} tickLine={false} />
                      <YAxis yAxisId="left" stroke="#64748b" fontSize={11} />
                      <YAxis yAxisId="right" orientation="right" stroke="#64748b" fontSize={11} unit="₹" />
                      <Tooltip
                        contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '8px', color: '#1e293b' }}
                        labelStyle={{ color: '#334155' }}
                      />
                      <Legend wrapperStyle={{ color: '#334155', fontSize: 12 }} />
                      <Bar yAxisId="left" dataKey="bookings" fill="#3b82f6" name="Bookings" radius={[4, 4, 0, 0]} />
                      <Bar yAxisId="right" dataKey="revenue" fill="#10b981" name="Revenue (₹)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-64 flex items-center justify-center text-sm text-slate-500">
                  No daily booking history recorded yet.
                </div>
              )}
            </div>

            {/* 3. Slot Status Distribution Pie */}
            <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm">
              <h3 className="text-sm font-bold text-slate-900 mb-4">
                Current Slot Status Distribution
              </h3>

              {slotPieData.length > 0 ? (
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={slotPieData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={75}
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        labelLine={false}
                      >
                        {slotPieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '8px', color: '#1e293b' }}
                        labelStyle={{ color: '#334155' }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-56 flex items-center justify-center text-sm text-slate-500">
                  No slot data available.
                </div>
              )}
            </div>

            {/* 4. Booking Status Distribution Pie */}
            <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm">
              <h3 className="text-sm font-bold text-slate-900 mb-4">
                Booking Status Breakdown
              </h3>

              {bookingPieData.length > 0 ? (
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={bookingPieData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={75}
                        label={({ name, value }) => `${name}: ${value}`}
                        labelLine={false}
                      >
                        {bookingPieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '8px', color: '#1e293b' }}
                        labelStyle={{ color: '#334155' }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-56 flex items-center justify-center text-sm text-slate-500">
                  No bookings found for this lot yet.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
