import client from './client';

export const parkingApi = {
  async getLots() {
    const res = await client.get('/lots');
    return res.data;
  },

  async updateLot(lotId, data) {
    const res = await client.put(`/lots/${lotId}`, data);
    return res.data;
  },

  async getLotSlots(lotId) {
    const res = await client.get(`/lots/${lotId}/slots`);
    return res.data;
  },

  async getInsights(days = 14, lotId = null) {
    const params = { days };
    if (lotId) params.lot_id = lotId;
    const res = await client.get('/lots/insights', { params });
    return res.data;
  },

  async detectSlots(lotId, file) {
    const formData = new FormData();
    formData.append('lot_id', lotId);
    formData.append('file', file);

    const res = await client.post('/detect', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return res.data; // [{ slot_id, state }]
  },

  async createLotFromImage(name, file) {
    const formData = new FormData();
    formData.append('name', name);
    formData.append('file', file);

    const res = await client.post('/lots/from-image', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return res.data; // { lot_id, name, slots_created, occupied, vacant }
  },

  async addSlot(lotId, { slot_number, detected_state = 'vacant', polygon_coords = [0, 0, 100, 100] }) {
    const res = await client.post(`/lots/${lotId}/slots`, {
      slot_number,
      detected_state,
      polygon_coords,
    });
    return res.data;
  },

  async updateSlot(lotId, slotId, data) {
    const res = await client.put(`/lots/${lotId}/slots/${slotId}`, data);
    return res.data;
  },

  async deleteSlot(lotId, slotId) {
    const res = await client.delete(`/lots/${lotId}/slots/${slotId}`);
    return res.data;
  },
};
