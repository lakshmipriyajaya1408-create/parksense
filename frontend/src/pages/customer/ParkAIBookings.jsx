import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  Calendar, 
  Clock, 
  MapPin, 
  Car, 
  ArrowRight, 
  CheckCircle2, 
  Navigation, 
  QrCode,
  Footprints,
  XCircle,
  Plus,
  Download,
  CircleX
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import { useParkAI } from './ParkAIContext';

function PassQrCode({ bookingId }) {
  const seed = [...String(bookingId)].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  const cells = Array.from({ length: 13 * 13 }, (_, index) => {
    const row = Math.floor(index / 13);
    const column = index % 13;
    const inTopLeft = row < 4 && column < 4;
    const inTopRight = row < 4 && column > 8;
    const inBottomLeft = row > 8 && column < 4;
    return !inTopLeft && !inTopRight && !inBottomLeft
      && ((row * 7 + column * 5 + seed) % 4 !== 0);
  });

  return (
    <svg viewBox="0 0 182 182" role="img" aria-label={`QR code for ${bookingId}`} className="w-[122px] h-[122px]">
      <rect width="182" height="182" rx="18" fill="#f8fafc" />
      {[
        [14, 14],
        [122, 14],
        [14, 122],
      ].map(([x, y]) => (
        <g key={`${x}-${y}`}>
          <rect x={x} y={y} width="46" height="46" rx="7" fill="#0f172a" />
          <rect x={x + 8} y={y + 8} width="30" height="30" rx="4" fill="#fff" />
          <rect x={x + 16} y={y + 16} width="14" height="14" rx="2" fill="#0f172a" />
        </g>
      ))}
      {cells.map((filled, index) => {
        if (!filled) return null;
        const row = Math.floor(index / 13);
        const column = index % 13;
        return <rect key={index} x={68 + column * 8} y={14 + row * 8} width="6" height="6" rx="1.5" fill="#0f172a" />;
      })}
    </svg>
  );
}

export function ParkAIBookings() {
  const navigate = useNavigate();
  const { bookings, setActiveBooking, cancelBooking } = useParkAI();
  const [cancelPromptId, setCancelPromptId] = useState(null);
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancelError, setCancelError] = useState(null);
  const [remainingSeconds, setRemainingSeconds] = useState(1 * 3600 + 59 * 60 + 52);
  const [extendedMinutes, setExtendedMinutes] = useState(0);
  const [receiptBooking, setReceiptBooking] = useState(null);
  const upcomingBookings = bookings.filter((b) => b.status === 'Confirmed' || b.status === 'active');
  const pastBookings = bookings.filter((b) => b.status === 'Completed' || b.status === 'cancelled');

  useEffect(() => {
    if (!upcomingBookings.length) return undefined;
    const timer = window.setInterval(() => {
      setRemainingSeconds((seconds) => Math.max(0, seconds - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [upcomingBookings.length]);

  const handleViewReservation = (booking) => {
    setActiveBooking(booking);
    navigate('/confirmation');
  };

  const handleNavigate = (booking) => {
    setActiveBooking(booking);
    navigate('/navigation');
  };

  const formattedRemainingTime = `${String(Math.floor(remainingSeconds / 3600)).padStart(2, '0')}:${String(Math.floor((remainingSeconds % 3600) / 60)).padStart(2, '0')}:${String(remainingSeconds % 60).padStart(2, '0')}`;

  const handleExtend = () => {
    setExtendedMinutes((minutes) => minutes + 30);
    setRemainingSeconds((seconds) => seconds + 30 * 60);
  };

  const handleReceipt = (booking) => {
    setActiveBooking(booking);
    setReceiptBooking(booking);
  };

  const downloadReceipt = (booking) => {
    const pdf = new jsPDF();
    const left = 20;
    let y = 24;

    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(20);
    pdf.setTextColor(37, 99, 235);
    pdf.text('ParkAI Parking Receipt', left, y);

    y += 14;
    pdf.setDrawColor(226, 232, 240);
    pdf.line(left, y, 190, y);
    y += 12;

    const details = [
      ['Receipt / Booking ID', booking.id],
      ['Parking', booking.lotName],
      ['Location', booking.location],
      ['Date', booking.date],
      ['Time', booking.timeWindow],
      ['Slot / Bay', booking.slot],
      ['Vehicle', booking.vehicle || 'Not specified'],
      ['Status', booking.status === 'cancelled' ? 'Cancelled' : 'Confirmed'],
    ];

    details.forEach(([label, value]) => {
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(10);
      pdf.setTextColor(100, 116, 139);
      pdf.text(label, left, y);
      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(15, 23, 42);
      const lines = pdf.splitTextToSize(String(value || '-'), 110);
      pdf.text(lines, 85, y);
      y += Math.max(10, lines.length * 5 + 3);
    });

    y += 4;
    pdf.setDrawColor(226, 232, 240);
    pdf.line(left, y, 190, y);
    y += 12;
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(14);
    pdf.setTextColor(15, 23, 42);
    pdf.text(`Amount Paid: INR ${booking.amount || 0}`, left, y);
    pdf.save(`ParkAI-${booking.id}-receipt.pdf`);
  };

  const handleCancelBooking = async (booking) => {
    setIsCancelling(true);
    setCancelError(null);
    try {
      await cancelBooking(booking.id);
      setCancelPromptId(null);
    } catch (error) {
      console.error('Unable to cancel booking:', error);
      setCancelError({
        bookingId: booking.id,
        message: error?.response?.data?.detail || error?.message || 'Unable to cancel this reservation. Please try again.',
      });
    } finally {
      setIsCancelling(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Page Header */}
      <div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
          My Parking Passes
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Manage your active reservations, digital QR boarding passes, and parking receipts.
        </p>
      </div>

      {receiptBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/35 px-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="receipt-title">
          <div className="w-full max-w-md rounded-[2rem] border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-emerald-700">Payment Receipt</p>
                <h2 id="receipt-title" className="mt-1 text-xl font-black text-slate-900">{receiptBooking.lotName}</h2>
              </div>
              <button
                type="button"
                onClick={() => setReceiptBooking(null)}
                className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close receipt"
              >
                <CircleX className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3 py-5 text-sm">
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Booking ID</span>
                <span className="font-mono font-bold text-slate-900">{receiptBooking.id}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Location</span>
                <span className="text-right font-semibold text-slate-800">{receiptBooking.location}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Date & Time</span>
                <span className="text-right font-semibold text-slate-800">{receiptBooking.date} · {receiptBooking.timeWindow}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Slot / Bay</span>
                <span className="font-semibold text-slate-800">{receiptBooking.slot}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Vehicle</span>
                <span className="text-right font-semibold text-slate-800">{receiptBooking.vehicle || 'Not specified'}</span>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-2xl bg-slate-50 px-5 py-4">
              <span className="font-bold text-slate-700">Amount Paid</span>
              <span className="text-2xl font-black text-slate-900">₹{receiptBooking.amount || 0}</span>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => window.print()}
                className="h-12 rounded-xl border border-slate-200 bg-white text-sm font-bold text-slate-700 hover:bg-slate-50"
              >
                Print
              </button>
              <button
                type="button"
                onClick={() => downloadReceipt(receiptBooking)}
                className="h-12 rounded-xl bg-blue-600 text-sm font-bold text-white hover:bg-blue-700"
              >
                Download
              </button>
            </div>
          </div>
        </div>
      )}

      {/* UPCOMING RESERVATIONS */}
      <div className="space-y-4">
        <h2 className="text-xs font-bold text-blue-600 uppercase tracking-wider flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-blue-600 " />
          Active / Upcoming Reservations ({upcomingBookings.length})
        </h2>

        {upcomingBookings.map((b) => {
          const plate = b.vehicle?.match(/[A-Z]{2}\s*\d{2}\s*[A-Z]{1,2}\s*\d{3,4}/i)?.[0]
            || b.vehicle?.match(/TN\s*\d{2}\s*[A-Z]{2}\s*\d+/i)?.[0]
            || 'EV-904K';
          const pin = String((Number(String(b.id).replace(/\D/g, '')) || 9349) % 10000).padStart(4, '0');

          return (
          <div
            key={b.id}
            className="relative overflow-hidden bg-white rounded-[2rem] px-5 sm:px-8 py-7 shadow-[0_12px_35px_rgba(37,99,235,0.08)] border border-slate-200/90 space-y-6"
          >
            <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5">
              <div className="min-w-0">
                <p className="text-sm font-bold text-emerald-700 tracking-[0.08em] uppercase">
                  Active Gate Pass · {String(b.id).replace('PK-', 'RES-')}
                </p>
                <h3 className="text-2xl sm:text-3xl font-black text-slate-900 mt-2 leading-tight">
                  {b.lotName}
                </h3>
                <p className="text-base text-slate-600 mt-1">Level P1 · Bay {b.slot}</p>
              </div>

              <div className="self-start rounded-2xl bg-slate-50 border border-slate-100 p-3">
                <PassQrCode bookingId={b.id} />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-2xl bg-slate-50 px-5 py-4">
                <span className="text-sm text-slate-500 block">Time Remaining</span>
                <span className="block mt-2 text-2xl sm:text-3xl font-mono font-bold text-blue-600 tracking-wide">{formattedRemainingTime}</span>
                {extendedMinutes > 0 && <span className="mt-1 block text-[11px] font-bold text-emerald-700">+{extendedMinutes} min added</span>}
              </div>
              <div className="rounded-2xl bg-slate-50 px-5 py-4">
                <span className="text-sm text-slate-500 block">Gate Entry PIN</span>
                <span className="block mt-2 text-2xl sm:text-3xl font-black text-slate-800 tracking-wide">{pin}</span>
              </div>
              <div className="rounded-2xl bg-slate-50 px-5 py-4">
                <span className="text-sm text-slate-500 block">ANPR Plate</span>
                <span className="block mt-2 text-2xl sm:text-3xl font-mono font-black text-slate-800 tracking-wide uppercase">{plate}</span>
              </div>
            </div>

            {cancelPromptId === b.id && (
              <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 space-y-3">
                <p className="text-sm font-semibold text-rose-900">
                  Cancel this reservation and release slot {b.slot}?
                </p>
                {cancelError?.bookingId === b.id && (
                  <p role="alert" className="text-xs font-medium text-rose-700">{cancelError.message}</p>
                )}
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setCancelPromptId(null);
                      setCancelError(null);
                    }}
                    disabled={isCancelling}
                    className="px-4 py-2 rounded-xl bg-white text-slate-700 text-xs font-bold border border-slate-200 disabled:opacity-50"
                  >
                    Keep reservation
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCancelBooking(b)}
                    disabled={isCancelling}
                    className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold disabled:opacity-50"
                  >
                    {isCancelling ? 'Cancelling...' : 'Confirm cancellation'}
                  </button>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            {cancelPromptId !== b.id && (
              <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_auto_auto] gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleExtend}
                  className="w-full h-14 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-[0_8px_20px_rgba(37,99,235,0.16)] transition flex items-center justify-center gap-2"
                >
                  <Plus className="w-5 h-5" />
                  <span>Extend +30 min</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleReceipt(b)}
                  className="h-14 px-6 rounded-2xl bg-white hover:bg-slate-50 text-slate-700 font-bold text-sm border border-slate-200 transition flex items-center justify-center gap-2"
                >
                  <Download className="w-5 h-5" />
                  <span>Receipt</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCancelError(null);
                    setCancelPromptId(b.id);
                  }}
                  className="h-14 px-6 rounded-2xl bg-white hover:bg-rose-50 text-rose-600 font-bold text-sm border border-rose-200 transition flex items-center justify-center gap-2"
                >
                  <CircleX className="w-5 h-5" />
                  <span>Release Bay</span>
                </button>
              </div>
            )}
          </div>
          );
        })}
      </div>

      {/* PAST BOOKINGS */}
      <div className="space-y-4 pt-4 border-t border-slate-200/80">
        <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
          Past Bookings ({pastBookings.length})
        </h2>

        <div className="space-y-3">
          {pastBookings.map((b) => (
            <div
              key={b.id}
              className="bg-white rounded-3xl p-5 shadow-[0_2px_15px_rgba(0,0,0,0.02)] border border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="text-base font-bold text-slate-800">{b.lotName}</h4>
                  <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full font-semibold">
                    {b.status === 'cancelled' ? 'Cancelled' : 'Completed'}
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  {b.date} • {b.timeWindow} • Slot {b.slot}
                </p>
              </div>

              <div className="flex items-center gap-4">
                <span className="text-sm font-bold text-slate-700">₹{b.amount}</span>
                <button
                  onClick={() => handleReceipt(b)}
                  className="px-4 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition"
                >
                  Receipt
                </button>
              </div>

            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
