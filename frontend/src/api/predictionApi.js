import client from './client';

const normalizeArrivalTime = (value) => {
  if (!value || value.toLowerCase() === 'now') return null;

  const isoDate = /^\d{4}-\d{2}-\d{2}T/.test(value);
  if (isoDate) return value;

  const match = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(value.trim());
  if (!match) return value;

  let hours = Number(match[1]) % 12;
  if (match[3].toUpperCase() === 'PM') hours += 12;

  const arrival = new Date();
  arrival.setHours(hours, Number(match[2]), 0, 0);
  if (arrival <= new Date()) arrival.setDate(arrival.getDate() + 1);
  return arrival.toISOString();
};

export const predictionApi = {
  async getAvailability(lotId, at = null, slotId = null) {
    const params = { lot_id: lotId };
    if (at) params.at = at;
    if (slotId) params.slot_id = slotId;

    const res = await client.get('/predict/availability', { params });
    return res.data;
  },

  async getQuote(slotId, start, end) {
    const params = {
      slot_id: slotId,
      start,
      end,
    };
    const res = await client.get('/predict/quote', { params });
    return res.data;
  },

  async planTrip({ source, destination, travel_time_minutes = 30, arrival_time = null, duration_hours = 2.0, vehicle_type = null, preference = null, search_radius_km = null }) {
    const payload = {
      source: source || 'My Current Location',
      destination,
      travel_time_minutes: Number(travel_time_minutes),
      duration_hours: Number(duration_hours),
    };
    const normalizedArrivalTime = normalizeArrivalTime(arrival_time);
    if (normalizedArrivalTime) payload.arrival_time = normalizedArrivalTime;
    if (vehicle_type) payload.vehicle_type = vehicle_type;
    if (preference) payload.preference = preference;
    if (search_radius_km) payload.search_radius_km = Number(search_radius_km);
    const res = await client.post('/predict/trip-planner', payload);
    return res.data;
  },
};
