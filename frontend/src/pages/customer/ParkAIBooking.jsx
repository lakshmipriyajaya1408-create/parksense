import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  ArrowLeft, 
  ArrowRight, 
  Calendar, 
  Clock, 
  CreditCard, 
  ShieldCheck, 
  Car, 
  MapPin, 
  CheckCircle2,
  Sparkles,
  AlertCircle
} from 'lucide-react';
import { useParkAI } from './ParkAIContext';
import { parkingApi } from '../../api/parkingApi';
import { bookingApi } from '../../api/bookingApi';
import { getBookingDateOptions } from '../../utils/bookingDates';

export function ParkAIBooking() {
  const navigate = useNavigate();
  const { 
    selectedLot, 
    selectedSlot, 
    bookingDate, 
    setBookingDate,
    arrivalTime, 
    setArrivalTime,
    durationHours, 
    setDurationHours,
    createBooking
  } = useParkAI();

  const [paymentMethod, setPaymentMethod] = useState('upi'); // 'upi' | 'card' | 'counter'
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);
  const [whatsappPhone, setWhatsappPhone] = useState('');
  const [whatsappConsent, setWhatsappConsent] = useState(false);

  const slotNumber = typeof selectedSlot === 'string' ? selectedSlot : selectedSlot?.slot_number || 'P2';
  const parkingRate = selectedLot.hourlyRate || 30;
  const parkingTotal = parkingRate * durationHours;
  const serviceFee = 5;
  const grandTotal = parkingTotal + serviceFee;
  const bookingDateOptions = getBookingDateOptions();

  const handleConfirmReservation = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      // 13. SLOT RESERVATION VALIDATION: Verify slot is still marked available by YOLO
      const latestSlots = await parkingApi.getLotSlots(selectedLot.id);
      const targetSlot = latestSlots.find(
        (s) => s.slot_number === slotNumber || s.id === selectedSlot?.id
      );

      if (targetSlot && targetSlot.status === 'occupied') {
        setErrorMessage(
          `${slotNumber} is no longer available (detected occupied by YOLO camera). Please select another live available slot.`
        );
        setIsSubmitting(false);
        return;
      }

      const reservation = {
        lotId: selectedLot.id,
        lotName: selectedLot.name,
        slot: slotNumber,
        slotId: targetSlot?.id || selectedSlot?.id,
        date: bookingDate,
        timeWindow: `${arrivalTime} – 5:00 PM`,
        amount: grandTotal,
      };
      const whatsappPreferences = {
        whatsapp_phone: whatsappPhone.trim() || null,
        whatsapp_consent: whatsappConsent,
      };

      if (paymentMethod === 'counter') {
        await createBooking({ ...reservation, ...whatsappPreferences });
        navigate('/confirmation');
        return;
      }

      if (!window.Razorpay) {
        throw new Error('Razorpay Checkout could not load. Check your internet connection and try again.');
      }

      const now = new Date();
      const start = new Date(now.getTime() + 60 * 1000);
      const end = new Date(start.getTime() + durationHours * 3600 * 1000);
      const paymentOrder = await bookingApi.createPaymentOrder({
        slot_id: Number(targetSlot?.id || selectedSlot?.id),
        start_time: start.toISOString(),
        end_time: end.toISOString(),
        ...whatsappPreferences,
      });
      const booking = paymentOrder.booking;

      const options = {
        key: paymentOrder.key_id,
        amount: paymentOrder.amount,
        currency: paymentOrder.currency,
        name: 'ParkSense AI',
        description: `Parking slot ${slotNumber} at ${selectedLot.name}`,
        order_id: paymentOrder.razorpay_order_id,
        method: paymentMethod === 'upi' ? { upi: true, card: false } : { upi: false, card: true },
        theme: { color: '#2563eb' },
        modal: {
          ondismiss: () => setIsSubmitting(false),
        },
        handler: async (response) => {
          try {
            const verifiedBooking = await bookingApi.verifyPayment({
              booking_id: booking.id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            await createBooking({
              ...reservation,
              amount: verifiedBooking.price,
              backendBooking: verifiedBooking,
              ...whatsappPreferences,
            });
            navigate('/confirmation');
          } catch (paymentError) {
            const detail = paymentError?.response?.data?.detail;
            setErrorMessage(
              typeof detail === 'string'
                ? detail
                : 'Payment verification failed. Please contact support before trying again.'
            );
          } finally {
            setIsSubmitting(false);
          }
        },
      };

      const checkout = new window.Razorpay(options);
      checkout.open();
    } catch (err) {
      console.error('Unable to verify or save booking:', err);
      const detail = err?.response?.data?.detail;
      setErrorMessage(
        typeof detail === 'string'
          ? detail
          : err?.message || 'Unable to save this reservation. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Top back link */}
      <div className="flex items-center justify-between">
        <Link
          to={`/select-slot/${selectedLot.id || 11}`}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white text-slate-700 hover:text-blue-600 font-medium text-xs shadow-sm border border-slate-100 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Change Slot ({slotNumber})</span>
        </Link>

        <span className="text-xs font-semibold text-slate-400">
          Step 3 of 4: Booking & Time
        </span>
      </div>

      {/* Main Reservation Card */}
      <div className="bg-white rounded-[2.5rem] p-6 sm:p-9 shadow-[0_10px_40px_rgba(0,0,0,0.04)] border border-slate-100 space-y-8">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-bold mb-2">
            <span>🅿️</span>
            <span>{selectedLot.name}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Confirm your reservation
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Slot <strong className="text-blue-600 font-extrabold">{slotNumber}</strong> will be immediately locked for you.
          </p>
        </div>

        {/* Real-time YOLO Conflict Warning */}
        {errorMessage && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            <div className="flex-1">
              <p>{errorMessage}</p>
              <Link to={`/select-slot/${selectedLot.id}`} className="underline font-bold text-rose-900 mt-1 inline-block">
                Choose another available slot →
              </Link>
            </div>
          </div>
        )}

        {/* Simple Time & Duration Selection */}
        <form onSubmit={handleConfirmReservation} className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Date */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider">
                Date
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 text-blue-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <select
                  value={bookingDate}
                  onChange={(e) => setBookingDate(e.target.value)}
                  className="w-full bg-slate-50 font-semibold text-xs text-slate-800 rounded-2xl pl-10 pr-4 py-3.5 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition"
                >
                  {bookingDateOptions.map(({ value, label }) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Arrival Time */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider">
                Arrival Time
              </label>
              <div className="relative">
                <Clock className="w-4 h-4 text-blue-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <select
                  value={arrivalTime}
                  onChange={(e) => setArrivalTime(e.target.value)}
                  className="w-full bg-slate-50 font-semibold text-xs text-slate-800 rounded-2xl pl-10 pr-4 py-3.5 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition"
                >
                  <option value="1:00 PM">1:00 PM</option>
                  <option value="2:00 PM">2:00 PM</option>
                  <option value="3:00 PM">3:00 PM</option>
                  <option value="4:00 PM">4:00 PM</option>
                  <option value="5:00 PM">5:00 PM</option>
                  <option value="6:00 PM">6:00 PM</option>
                </select>
              </div>
            </div>

            {/* Duration */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider">
                Parking Duration
              </label>
              <div className="relative">
                <Clock className="w-4 h-4 text-blue-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <select
                  value={durationHours}
                  onChange={(e) => setDurationHours(Number(e.target.value))}
                  className="w-full bg-slate-50 font-semibold text-xs text-slate-800 rounded-2xl pl-10 pr-4 py-3.5 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition"
                >
                  <option value={1}>1 Hour</option>
                  <option value={2}>2 Hours</option>
                  <option value={3}>3 Hours</option>
                  <option value={4}>4 Hours</option>
                </select>
              </div>
            </div>
          </div>

          {/* Pricing Summary Card */}
          <div className="p-5 rounded-3xl bg-slate-50/90 border border-slate-200/80 space-y-3">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Pricing Summary
            </h3>

            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between text-slate-600">
                <span>Parking ({durationHours} hours @ ₹{parkingRate}/hr)</span>
                <span className="font-semibold text-slate-900">₹{parkingTotal}</span>
              </div>
              <div className="flex items-center justify-between text-slate-600">
                <span>Service fee</span>
                <span className="font-semibold text-slate-900">₹{serviceFee}</span>
              </div>

              <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-base">
                <span className="font-bold text-slate-900">Total</span>
                <span className="text-2xl font-extrabold text-blue-600">
                  ₹{grandTotal}
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div>
              <label htmlFor="whatsapp-phone" className="block text-xs font-bold text-slate-700">
                WhatsApp mobile number <span className="font-medium text-slate-400">(optional)</span>
              </label>
              <input
                id="whatsapp-phone"
                type="tel"
                autoComplete="tel"
                value={whatsappPhone}
                onChange={(event) => setWhatsappPhone(event.target.value)}
                placeholder="+91 98765 43210"
                className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>
            <label className="flex items-start gap-2 text-xs leading-relaxed text-slate-600">
              <input
                type="checkbox"
                checked={whatsappConsent}
                onChange={(event) => setWhatsappConsent(event.target.checked)}
                className="mt-0.5 accent-blue-600"
              />
              <span>
                I agree to receive booking, parking update, expiry, and cancellation notifications on WhatsApp.
                This is optional; standard message/data charges may apply.
              </span>
            </label>
          </div>

          {/* Payment Method Quick Options */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider">
              Payment Method
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div
                onClick={() => setPaymentMethod('upi')}
                className={`p-3.5 rounded-2xl border cursor-pointer transition flex items-center justify-between ${
                  paymentMethod === 'upi'
                    ? 'border-blue-600 bg-blue-50/50 shadow-sm'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <div>
                  <p className="text-xs font-bold text-slate-900">UPI / QR Pay</p>
                  <p className="text-[10px] text-slate-500">GPay, PhonePe, Paytm</p>
                </div>
                <span className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                  paymentMethod === 'upi' ? 'border-blue-600 bg-blue-600' : 'border-slate-300'
                }`}>
                  {paymentMethod === 'upi' && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                </span>
              </div>

              <div
                onClick={() => setPaymentMethod('card')}
                className={`p-3.5 rounded-2xl border cursor-pointer transition flex items-center justify-between ${
                  paymentMethod === 'card'
                    ? 'border-blue-600 bg-blue-50/50 shadow-sm'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <div>
                  <p className="text-xs font-bold text-slate-900">Credit / Debit Card</p>
                  <p className="text-[10px] text-slate-500">Visa, Mastercard</p>
                </div>
                <span className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                  paymentMethod === 'card' ? 'border-blue-600 bg-blue-600' : 'border-slate-300'
                }`}>
                  {paymentMethod === 'card' && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                </span>
              </div>

              <div
                onClick={() => setPaymentMethod('counter')}
                className={`p-3.5 rounded-2xl border cursor-pointer transition flex items-center justify-between ${
                  paymentMethod === 'counter'
                    ? 'border-blue-600 bg-blue-50/50 shadow-sm'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <div>
                  <p className="text-xs font-bold text-slate-900">Pay at Gate</p>
                  <p className="text-[10px] text-slate-500">Cash / FASTag</p>
                </div>
                <span className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                  paymentMethod === 'counter' ? 'border-blue-600 bg-blue-600' : 'border-slate-300'
                }`}>
                  {paymentMethod === 'counter' && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                </span>
              </div>
            </div>
          </div>

          <div
            role="status"
            className={`p-4 rounded-2xl border text-xs flex items-start gap-3 ${
              paymentMethod === 'counter'
                ? 'bg-blue-50 border-blue-200 text-blue-900'
                : 'bg-amber-50 border-amber-200 text-amber-900'
            }`}
          >
            <AlertCircle className="w-5 h-5 shrink-0" />
            <div>
              <p className="font-bold">
                {paymentMethod === 'counter' ? 'Pay at Gate selected' : 'Payment deadline'}
              </p>
              <p className="mt-0.5">
                {paymentMethod === 'counter'
                  ? 'You can pay when you arrive at the parking gate.'
                  : 'Please complete payment within 15 minutes. If payment is not completed by then, your reservation will be cancelled.'}
              </p>
            </div>
          </div>

          {/* Primary CTA */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
            <span className="text-xs text-slate-400">
              * Validated live against Admin YOLO camera.
            </span>

            <button
              type="submit"
              disabled={isSubmitting}
              className="px-8 py-4 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-base shadow-lg shadow-blue-500/25 transition flex items-center gap-2 group disabled:opacity-50"
            >
              <span>{isSubmitting ? 'Verifying with YOLO...' : 'Confirm & Reserve'}</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition duration-150" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
