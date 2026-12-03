import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  CheckCircle2, 
  Navigation, 
  Calendar, 
  Clock, 
  MapPin, 
  Car, 
  Download, 
  Share2, 
  ArrowRight,
  ShieldCheck,
  Footprints,
  XCircle
} from 'lucide-react';
import { useParkAI } from './ParkAIContext';
import { bookingApi } from '../../api/bookingApi';

export function ParkAIConfirmation() {
  const navigate = useNavigate();
  const { activeBooking, selectedLot, selectedSlot, destination, cancelBooking } = useParkAI();
  const [showCancelPrompt, setShowCancelPrompt] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancelError, setCancelError] = useState('');
  const [whatsappStatus, setWhatsappStatus] = useState(activeBooking?.whatsappStatus || 'not_sent');

  const booking = activeBooking || {
    id: 'PK-20481',
    lotName: selectedLot?.name || 'Mylapore Parking Zone A',
    location: selectedLot?.location || 'Luz Church Road, Mylapore, Chennai',
    date: 'Today',
    timeWindow: '3:00 PM – 5:00 PM',
    slot: typeof selectedSlot === 'string' ? selectedSlot : selectedSlot?.slot_number || 'A-18',
    vehicle: 'Your vehicle (TN 09 BX 4821)',
    amount: (selectedLot?.hourlyRate || 30) * 2 + 5,
    walkingDistance: selectedLot?.distance || '800 m',
    walkingTime: selectedLot?.walkTime || '10 min',
    destination: destination || 'Destination',
  };
  const canCancelReservation = activeBooking
    && (activeBooking.status === 'Confirmed' || activeBooking.status === 'active');

  useEffect(() => {
    if (!activeBooking?.backendId || !localStorage.getItem('parksense_token')) return undefined;
    let active = true;
    let attempts = 0;
    const refreshStatus = async () => {
      try {
        const status = await bookingApi.getWhatsAppStatus(activeBooking.backendId);
        if (active) setWhatsappStatus(status.status);
      } catch (error) {
        console.error('Unable to load WhatsApp notification status:', error);
      }
      attempts += 1;
      if (attempts >= 12) window.clearInterval(timer);
    };
    const timer = window.setInterval(refreshStatus, 5000);
    refreshStatus();
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [activeBooking?.backendId]);

  const handleStartNavigation = () => {
    navigate('/navigation');
  };

  const handleViewBookings = () => {
    navigate('/my-bookings');
  };

  const handleCancelReservation = async () => {
    setIsCancelling(true);
    setCancelError('');
    try {
      await cancelBooking(booking.id);
      navigate('/my-bookings');
    } catch (error) {
      console.error('Unable to cancel reservation:', error);
      setCancelError(
        error?.response?.data?.detail || error?.message || 'Unable to cancel this reservation. Please try again.'
      );
    } finally {
      setIsCancelling(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Top Success Pill */}
      <div className="text-center space-y-2">
        <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-sm">
          <CheckCircle2 className="w-9 h-9" />
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          Reservation Confirmed
        </h1>
        <p className="text-sm text-slate-500">
          Your bay <strong className="text-slate-800">{booking.slot}</strong> is locked and ready for your arrival.
        </p>
      </div>

      {/* Modern Digital Parking Pass Card (Boarding Pass / Wallet Aesthetic) */}
      <div className="bg-white rounded-[2.5rem] shadow-[0_15px_50px_rgba(37,99,235,0.08)] border border-blue-50/80 overflow-hidden relative">
        {/* Pass Top Banner */}
        <div className="bg-blue-600 p-6 text-white text-center relative">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold tracking-widest uppercase opacity-80">
              PARKAI PASS
            </span>
            <span className="text-xs font-bold bg-white/20 backdrop-blur-md px-2.5 py-0.5 rounded-full">
              ✓ ACTIVE
            </span>
          </div>

          <h2 className="text-2xl font-extrabold tracking-tight mt-2">
            {booking.lotName}
          </h2>
          <p className="text-xs text-blue-100 flex items-center justify-center gap-1 mt-0.5">
            <MapPin className="w-3.5 h-3.5" />
            <span>{booking.location}</span>
          </p>
        </div>

        {/* Pass Details Body */}
        <div className="p-6 sm:p-8 space-y-6">
          {/* Key Grid */}
          <div className="grid grid-cols-2 gap-4 pb-6 border-b border-slate-100">
            <div>
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                Date
              </span>
              <p className="text-sm font-bold text-slate-800 mt-0.5">
                {booking.date}
              </p>
            </div>

            <div>
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                Time
              </span>
              <p className="text-sm font-bold text-slate-800 mt-0.5">
                {booking.timeWindow}
              </p>
            </div>

            <div>
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                Reserved Slot
              </span>
              <p className="text-xl font-extrabold text-blue-600 mt-0.5">
                {booking.slot}
              </p>
            </div>

            <div>
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                Vehicle
              </span>
              <p className="text-sm font-bold text-slate-800 mt-0.5">
                {booking.vehicle}
              </p>
            </div>
          </div>

          {/* Booking ID and QR Code Section */}
          <div className="flex flex-col items-center justify-center space-y-3 pt-2">
            <span className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider">
              Booking ID: <strong className="text-slate-900">{booking.id}</strong>
            </span>

            <div className="p-4 bg-slate-50 rounded-3xl border border-slate-200 shadow-inner flex flex-col items-center">
              {booking.parkingPassUrl ? (
                <img
                  src={`${booking.parkingPassUrl}/qr`}
                  alt="Secure digital parking pass QR code"
                  width="160"
                  height="160"
                  className="rounded-xl"
                />
              ) : (
                <p className="max-w-48 py-12 text-center text-xs text-slate-500">
                  A secure QR pass is available after online payment and HTTPS server setup.
                </p>
              )}
              <p className="text-[10px] text-slate-400 mt-2 font-medium">
                Secure digital parking pass
              </p>
            </div>
            {booking.parkingPassUrl && (
              <a
                href={booking.parkingPassUrl}
                target="_blank"
                rel="noreferrer"
                className="text-xs font-bold text-blue-600 underline"
              >
                Open secure parking pass
              </a>
            )}
          </div>

          <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4 text-xs text-emerald-900">
            <p className="font-bold">WhatsApp notification</p>
            <p className="mt-1">
              {whatsappStatus === 'delivered' && 'Delivered to your WhatsApp.'}
              {whatsappStatus === 'read' && 'Read on WhatsApp.'}
              {whatsappStatus === 'sent' && 'Accepted by WhatsApp; delivery status is pending.'}
              {whatsappStatus === 'pending' && 'Sending your booking confirmation.'}
              {whatsappStatus === 'failed' && 'Could not send. Check your number and WhatsApp setup.'}
              {whatsappStatus === 'not_configured' && 'WhatsApp is not configured on the server yet.'}
              {whatsappStatus === 'invalid_phone' && 'The saved WhatsApp number is invalid.'}
              {whatsappStatus === 'not_opted_in' && 'You did not opt in to WhatsApp notifications.'}
              {whatsappStatus === 'not_sent' && 'No WhatsApp notification has been sent for this booking.'}
            </p>
          </div>

          {/* Pedestrian guidance reminder */}
          <div className="p-3.5 rounded-2xl bg-blue-50 text-blue-900 text-xs flex items-center gap-2.5">
            <Footprints className="w-4 h-4 text-blue-600 shrink-0" />
            <span>
              <strong>Walk {booking.walkingDistance} ({booking.walkingTime})</strong> to {booking.destination || 'your destination'} after parking at Slot {typeof booking.slot === 'string' ? booking.slot : booking.slot?.slot_number || 'P2'}.
            </span>
          </div>

          {showCancelPrompt && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 space-y-3">
              <p className="text-sm font-semibold text-rose-900">
                Cancel this reservation and release slot {booking.slot}?
              </p>
              {cancelError && <p role="alert" className="text-xs font-medium text-rose-700">{cancelError}</p>}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowCancelPrompt(false);
                    setCancelError('');
                  }}
                  disabled={isCancelling}
                  className="px-4 py-2 rounded-xl bg-white text-slate-700 text-xs font-bold border border-slate-200 disabled:opacity-50"
                >
                  Keep reservation
                </button>
                <button
                  type="button"
                  onClick={handleCancelReservation}
                  disabled={isCancelling}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold disabled:opacity-50"
                >
                  {isCancelling ? 'Cancelling...' : 'Confirm cancellation'}
                </button>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="space-y-2.5 pt-2">
            <button
              onClick={handleStartNavigation}
              className="w-full py-4 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-lg shadow-blue-500/25 transition flex items-center justify-center gap-2"
            >
              <Navigation className="w-4 h-4" />
              <span>Navigate to Parking</span>
            </button>

            <button
              onClick={handleViewBookings}
              className="w-full py-3.5 rounded-2xl bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold text-xs transition text-center"
            >
              View Booking History
            </button>

            {!showCancelPrompt && canCancelReservation && (
              <button
                type="button"
                onClick={() => setShowCancelPrompt(true)}
                className="w-full py-3.5 rounded-2xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-100 font-bold text-xs transition flex items-center justify-center gap-2"
              >
                <XCircle className="w-4 h-4" />
                <span>Cancel Reservation</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
