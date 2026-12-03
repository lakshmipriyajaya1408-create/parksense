import client from './client';

export const notificationApi = {
  async getMyNotifications() {
    const res = await client.get('/notifications/me');
    return res.data; // [{ id, message, created_at }]
  },
};
