import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Scan,
  PlusSquare,
  Radio,
  BarChart3,
  Cpu,
  AlertTriangle,
  DollarSign,
  Layers,
  ArrowRight,
  TrendingUp,
  ShieldAlert,
  CalendarCheck,
  Users,
  RefreshCw,
  Edit3,
  MessageCircle
} from 'lucide-react';
import { parkingApi } from '../../api/parkingApi';
import { adminApi } from '../../api/adminApi';
import { LoadingState } from '../../components/LoadingState';
import { ErrorState } from '../../components/ErrorState';
import { parseApiError } from '../../utils/errors';
import { formatDateTime } from '../../utils/date';
import { SlotManager } from '../../components/SlotManager';
import { EditLotModal } from '../../components/EditLotModal';

export function AdminDashboard() {
  const [lots, setLots] = useState([]);
  const [selectedLotId, setSelectedLotId] = useState('');
  const [analytics, setAnalytics] = useState(null);
  const [slotOverview, setSlotOverview] = useState(null);
  const [alerts, setAlerts] = useState(null);
  const [recentBookings, setRecentBookings] = useState([]);
  const [whatsappHistory, setWhatsappHistory] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isEditLotOpen, setIsEditLotOpen] = useState(false);

  const fetchLots = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await parkingApi.getLots();
      setLots(data);
      if (data.length > 0) {
        setSelectedLotId(String(data[0].id));
      }
    } catch (err) {
      setError(parseApiError(err));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchLots();
  }, []);

  // Fetch lot analytics and alerts when selected lot changes
  useEffect(() => {
    if (!selectedLotId) return;
    async function loadLotData() {
      try {
        if (selectedLotId === 'all') {
          const [allAnalytics, allBookings, allWhatsAppHistory] = await Promise.all([
            Promise.all(lots.map((l) => adminApi.getAnalytics(l.id).catch(() => null))),
            adminApi.getAllBookings().catch(() => []),
            adminApi.getWhatsAppNotifications().catch(() => []),
          ]);
          const valid = (allAnalytics || []).filter(Boolean);
          const aggSlots = {
            total: lots.reduce((acc, l) => acc + (l.total_slots || 0), 0),
            vacant: valid.reduce((acc, a) => acc + (a.slots?.vacant || 0), 0),
            occupied: valid.reduce((acc, a) => acc + (a.slots?.occupied || 0), 0),
            reserved: valid.reduce((acc, a) => acc + (a.slots?.reserved || 0), 0),
            unknown: valid.reduce((acc, a) => acc + (a.slots?.unknown || 0), 0),
          };
          const activeBookings = (allBookings || []).filter((b) => b.status === 'active');
          const completedBookings = (allBookings || []).filter((b) => b.status === 'completed');
          const cancelledBookings = (allBookings || []).filter((b) => b.status === 'cancelled');
          const aggBookings = {
            total: (allBookings || []).length,
            active_now: activeBookings.length,
            by_status: {
              active: activeBookings.length,
              completed: completedBookings.length,
              cancelled: cancelledBookings.length,
              overstay: (allBookings || []).filter((b) => b.status === 'overstay').length,
            },
            reassigned: (allBookings || []).filter((b) => b.reassigned_from !== null).length,
          };
          const aggRevenue = {
            booked: (allBookings || []).filter((b) => b.status !== 'cancelled').reduce((acc, b) => acc + (b.price || 0), 0),
            completed: completedBookings.reduce((acc, b) => acc + (b.price || 0), 0),
          };

          setAnalytics({
            lot_id: 'all',
            slots: aggSlots,
            bookings: aggBookings,
            revenue: aggRevenue,
          });
          setAlerts(null);
          setRecentBookings((allBookings || []).slice(0, 5));
          setWhatsappHistory(allWhatsAppHistory || []);
        } else {
          const [anData, alData, bookData, historyData] = await Promise.all([
            adminApi.getAnalytics(selectedLotId).catch(() => null),
            adminApi.getAlerts(selectedLotId).catch(() => null),
            adminApi.getAllBookings(selectedLotId).catch(() => []),
            adminApi.getWhatsAppNotifications(selectedLotId).catch(() => []),
          ]);
          setAnalytics(anData);
          setAlerts(alData);
          setRecentBookings((bookData || []).slice(0, 5)); // show last 5
          setWhatsappHistory(historyData || []);
        }
      } catch (err) {
        console.error('Error fetching admin lot data:', err);
      }
    }
    loadLotData();
  }, [selectedLotId, lots]);

  if (isLoading) {
    return <LoadingState message="Loading administrator controls..." />;
  }

  if (error) {
    return <ErrorState error={error} onRetry={fetchLots} />;
  }

  const currentLot = lots.find((l) => String(l.id) === String(selectedLotId));
  const totalSlots = lots.reduce((acc, l) => acc + l.total_slots, 0);
  const currentSlotOverview = slotOverview?.lotId === String(selectedLotId) ? slotOverview : null;

  return (
    <div className="space-y-8">
      {/* Top Banner */}
      {/* Top Banner */}
      <div className="bg-white rounded-3xl p-6 md:p-8 border border-slate-100 shadow-[0_4px_25px_rgba(0,0,0,0.03)] flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <span className="text-xs font-bold text-blue-700 bg-blue-50 border border-blue-200/80 px-3 py-1 rounded-full uppercase tracking-widest inline-flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-blue-600 " />
            ParkAI Operations Workspace
          </span>
          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 mt-2">
            ParkSense AI Command Center
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Real-time computer vision inference, automated slot creation, and dynamic pricing management.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/admin/detection"
            className="px-5 py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-500/25 transition flex items-center gap-2"
          >
            <Scan className="w-4 h-4" />
            <span>Run YOLO Detection</span>
          </Link>
          <Link
            to="/admin/create-lot"
            className="px-4 py-2.5 rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs font-bold text-slate-700 transition flex items-center gap-1.5"
          >
            <PlusSquare className="w-4 h-4 text-blue-600" />
            <span>Create Lot with AI</span>
          </Link>
        </div>
      </div>

      {/* Lot Selector */}
      <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <span className="text-xs text-slate-600 uppercase font-semibold">
          Active Lot Telemetry:{' '}
          <strong className="text-blue-600 font-extrabold">
            {selectedLotId === 'all' ? 'All Lots (Entire Network)' : currentLot?.name}
          </strong>
        </span>

        <div className="flex items-center gap-2">
          <label className="text-xs text-slate-600 font-bold uppercase">SELECT LOT:</label>
          <select
            value={selectedLotId}
            onChange={(e) => setSelectedLotId(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-800 font-semibold focus:outline-none focus:border-blue-500 transition"
          >
            <option value="all">⚡ All Lots (Network-Wide)</option>
            {lots.map((lot) => (
              <option key={lot.id} value={lot.id}>
                {lot.name} (Lot #{lot.id})
              </option>
            ))}
          </select>
          {selectedLotId !== 'all' && (
            <button
              onClick={() => setIsEditLotOpen(true)}
              className="px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 hover:border-blue-500 text-blue-600 text-xs font-bold flex items-center gap-1 transition"
              title="Rename this facility"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Rename</span>
            </button>
          )}
        </div>
      </div>

      {/* Real-time KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-[0_2px_15px_rgba(0,0,0,0.02)]">
          <span className="text-[10px] text-slate-600 font-bold uppercase tracking-wider block">TOTAL SLOTS</span>
          <div className="text-3xl font-extrabold text-slate-900 mt-1">
            {analytics?.slots?.total ?? currentLot?.total_slots ?? '—'}
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">Network: {totalSlots}</span>
        </div>

        <div className="bg-emerald-50/80 rounded-2xl p-5 border border-emerald-200/80 shadow-[0_2px_15px_rgba(16,185,129,0.04)]">
          <span className="text-[10px] text-emerald-800 font-bold uppercase tracking-wider block">VACANT BAYS</span>
          <div className="text-3xl font-extrabold text-emerald-700 mt-1">
            {currentSlotOverview?.vacant ?? analytics?.slots?.vacant ?? '—'}
          </div>
          <span className="text-[11px] text-emerald-600 mt-1 block">Ready for driver entry</span>
        </div>

        <div className="bg-rose-50/80 rounded-2xl p-5 border border-rose-200/80 shadow-[0_2px_15px_rgba(239,68,68,0.04)]">
          <span className="text-[10px] text-rose-800 font-bold uppercase tracking-wider block">OCCUPIED BAYS (YOLO)</span>
          <div className="text-3xl font-extrabold text-rose-700 mt-1">
            {currentSlotOverview?.occupied ?? analytics?.slots?.occupied ?? '—'}
          </div>
          <span className="text-[11px] text-rose-600 mt-1 block">Vehicle present</span>
        </div>

        <div className="bg-blue-50/80 rounded-2xl p-5 border border-blue-200/80 shadow-[0_2px_15px_rgba(37,99,235,0.04)]">
          <span className="text-[10px] text-blue-800 font-bold uppercase tracking-wider block">ACTIVE BOOKINGS</span>
          <div className="text-3xl font-extrabold text-blue-700 mt-1">
            {analytics?.bookings?.by_status?.active ?? analytics?.bookings?.active_now ?? '—'}
          </div>
          <span className="text-[11px] text-blue-600 mt-1 block">
            Live now: {analytics?.bookings?.active_now ?? 0} &nbsp;|&nbsp; Reassigned: {analytics?.bookings?.reassigned ?? 0}
          </span>
        </div>
      </div>

      {/* PARKING SLOT MANAGEMENT (Directly inside Admin Dashboard) */}
      <SlotManager
        lotId={selectedLotId}
        lotName={selectedLotId === 'all' ? 'All Lots' : currentLot?.name}
        onSlotsChanged={fetchLots}
        onSlotDataChanged={(lotId, slots) => {
          if (!slots) {
            setSlotOverview((current) => current?.lotId === lotId ? null : current);
            return;
          }
          setSlotOverview({
            lotId,
            vacant: slots.filter((slot) => slot.status === 'free' || slot.status === 'vacant').length,
            occupied: slots.filter((slot) => slot.status === 'occupied').length,
          });
        }}
      />

      {/* Alert Notices from Backend Rules */}
      {alerts && (alerts.overstays?.length > 0 || alerts.reassigned?.length > 0 || alerts.possible_no_shows?.length > 0) && (
        <div className="bg-rose-50 rounded-2xl p-5 border border-rose-200 space-y-3 text-xs">
          <div className="flex items-center gap-2 text-rose-800 font-bold uppercase tracking-wider">
            <ShieldAlert className="w-4 h-4 text-rose-600" />
            <span>Active Operational Alerts</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {alerts.overstays?.map((o, i) => (
              <div key={i} className="p-3 rounded-xl bg-white border border-rose-200 text-rose-900 shadow-sm">
                <span className="font-bold block">⚠ OVERSTAY: Slot {o.slot_number}</span>
                <span className="text-[11px] text-slate-500 mt-0.5 block">
                  Driver: {o.user} ({o.minutes_over} mins over)
                </span>
              </div>
            ))}

            {alerts.reassigned?.map((r, i) => (
              <div key={i} className="p-3 rounded-xl bg-white border border-amber-200 text-amber-900 shadow-sm">
                <span className="font-bold block">↺ REASSIGNED: Slot {r.slot_number}</span>
                <span className="text-[11px] text-slate-500 mt-0.5 block">
                  Moved from {r.from_slot} (Driver: {r.user})
                </span>
              </div>
            ))}

            {alerts.possible_no_shows?.map((ns, i) => (
              <div key={i} className="p-3 rounded-xl bg-white border border-slate-200 text-slate-800 shadow-sm">
                <span className="font-bold block text-slate-900">NO-SHOW RISK: Slot {ns.slot_number}</span>
                <span className="text-[11px] text-slate-500 mt-0.5 block">
                  Driver: {ns.user} (Grace period expired)
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Bookings Summary for this lot */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_2px_15px_rgba(0,0,0,0.02)] overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b border-slate-100">
          <span className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
            <CalendarCheck className="w-4 h-4 text-blue-600" />
            Bookings Summary — {currentLot?.name}
          </span>
          <Link
            to="/admin/bookings"
            className="text-xs font-bold text-blue-600 hover:text-blue-700 transition flex items-center gap-1"
          >
            View All Bookings <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

        <div className="p-4 grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
          {[
            { label: 'Total Bookings', value: analytics?.bookings?.total ?? 0, color: 'text-slate-900' },
            { label: 'Active Now', value: analytics?.bookings?.by_status?.active ?? 0, color: 'text-blue-600' },
            { label: 'Completed', value: analytics?.bookings?.by_status?.completed ?? 0, color: 'text-emerald-600' },
            { label: 'Cancelled', value: analytics?.bookings?.by_status?.cancelled ?? 0, color: 'text-slate-600' },
          ].map((s) => (
            <div key={s.label} className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-center">
              <div className="text-[10px] text-slate-600 font-bold uppercase">{s.label}</div>
              <div className={`text-2xl font-extrabold mt-1 ${s.color}`}>{s.value}</div>
            </div>
          ))}
        </div>

        <div className="px-4 pb-4 flex gap-4 text-xs text-slate-500">
          <span>Revenue Booked: <strong className="text-amber-600 font-bold">₹{(analytics?.revenue?.booked || 0).toFixed(2)}</strong></span>
          <span>Revenue Earned: <strong className="text-emerald-600 font-bold">₹{(analytics?.revenue?.completed || 0).toFixed(2)}</strong></span>
          <span>Reassigned: <strong className="text-blue-600 font-bold">{analytics?.bookings?.reassigned ?? 0}</strong></span>
        </div>
      </div>

      <section className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b border-slate-100">
          <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
            <MessageCircle className="w-4 h-4 text-emerald-600" />
            WhatsApp notification history
          </h2>
          <span className="text-[10px] text-slate-500">Latest 50</span>
        </div>
        {whatsappHistory.length === 0 ? (
          <p className="p-5 text-xs text-slate-500">No WhatsApp notifications recorded for this selection.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {whatsappHistory.map((item) => (
              <div key={item.id} className="flex flex-col gap-2 px-4 py-3 text-xs sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-bold text-slate-800">
                    Booking #{item.booking_id} · {item.event_type.replaceAll('_', ' ')}
                  </p>
                  <p className="mt-1 text-slate-500">
                    {item.customer} · {item.recipient_phone} · {formatDateTime(item.created_at)}
                  </p>
                  {item.error_message && (
                    <p className="mt-1 break-all text-rose-700">{item.error_message}</p>
                  )}
                </div>
                <span className={`w-fit rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${
                  ['sent', 'delivered', 'read'].includes(item.status)
                    ? 'bg-emerald-50 text-emerald-700'
                    : item.status === 'pending'
                      ? 'bg-amber-50 text-amber-700'
                      : 'bg-rose-50 text-rose-700'
                }`}>
                  {item.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Admin Modules Quick Launch */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link
          to="/admin/detection"
          className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm hover:border-blue-400 hover:shadow-md transition group"
        >
          <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 group-hover:bg-blue-600 group-hover:text-white flex items-center justify-center text-blue-600 mb-3 transition">
            <Scan className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-slate-900 group-hover:text-blue-600 transition">
            YOLO Detection Studio
          </h3>
          <p className="text-xs text-slate-500 mt-1 leading-relaxed">
            Upload CCTV images, trigger Python OpenCV YOLO detection, and sync bay states directly with the database.
          </p>
        </Link>

        <Link
          to="/admin/training"
          className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm hover:border-blue-400 hover:shadow-md transition group"
        >
          <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 group-hover:bg-blue-600 group-hover:text-white flex items-center justify-center text-blue-600 mb-3 transition">
            <Cpu className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-slate-900 group-hover:text-blue-600 transition">
            AI Model Training
          </h3>
          <p className="text-xs text-slate-500 mt-1 leading-relaxed">
            Generate synthetic history logs and train machine learning availability forecasting models for each lot.
          </p>
        </Link>

        <Link
          to="/admin/analytics"
          className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm hover:border-blue-400 hover:shadow-md transition group"
        >
          <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 group-hover:bg-blue-600 group-hover:text-white flex items-center justify-center text-blue-600 mb-3 transition">
            <BarChart3 className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-slate-900 group-hover:text-blue-600 transition">
            Analytics & Revenue
          </h3>
          <p className="text-xs text-slate-500 mt-1 leading-relaxed">
            Visualize 24-hour occupancy heatmaps, daily bookings, revenue breakdown, and automatic slot reassignments.
          </p>
        </Link>
      </div>

      {/* RENAME LOT / IOT MODAL */}
      <EditLotModal
        isOpen={isEditLotOpen}
        onClose={() => setIsEditLotOpen(false)}
        currentLot={currentLot}
        lots={lots}
        onLotUpdated={async () => {
          fetchLots();
        }}
      />
    </div>
  );
}
