import client from './client';

export const adminApi = {
  async getAnalytics(lotId) {
    const res = await client.get('/admin/analytics', {
      params: { lot_id: lotId },
    });
    return res.data;
  },

  async getAllBookings(lotId = null) {
    const params = lotId ? { lot_id: lotId } : {};
    const res = await client.get('/admin/bookings', { params });
    return res.data;
  },

  async getAlerts(lotId) {
    const res = await client.get('/admin/alerts', {
      params: { lot_id: lotId },
    });
    return res.data;
  },

  async getWhatsAppNotifications(lotId = null) {
    const params = lotId ? { lot_id: lotId } : {};
    const res = await client.get('/admin/whatsapp-notifications', {
      params: { ...params, limit: 50 },
    });
    return res.data;
  },

  async simulateHistory({ lot_id, days = 28, seed = 42, replace = true }) {
    const res = await client.post('/admin/simulate-history', {
      lot_id,
      days,
      seed,
      replace,
    });
    return res.data;
  },

  async trainPrediction({ lot_id }) {
    const res = await client.post('/admin/train-prediction', {
      lot_id,
    });
    return res.data;
  },
};
