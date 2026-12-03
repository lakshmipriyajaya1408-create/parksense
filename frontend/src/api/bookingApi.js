import client from './client';

export const bookingApi = {
  async createBooking({ slot_id, start_time, end_time }) {
    const res = await client.post('/bookings', {
      slot_id,
      start_time,
      end_time,
    });
    return res.data;
  },

  async getMyBookings() {
    const res = await client.get('/bookings/me');
    return res.data;
  },

  async markArrived(bookingId) {
    const res = await client.post(`/bookings/${bookingId}/arrive`);
    return res.data;
  },

  async cancelBooking(bookingId) {
    const res = await client.delete(`/bookings/${bookingId}`);
    return res.data;
  },

  async createPaymentOrder({ slot_id, start_time, end_time }) {
    const res = await client.post('/bookings/payment/order', {
      slot_id,
      start_time,
      end_time,
    });
    return res.data;
  },

  async verifyPayment({
    booking_id,
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
  }) {
    const res = await client.post('/bookings/payment/verify', {
      booking_id,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    });
    return res.data;
  },
};
