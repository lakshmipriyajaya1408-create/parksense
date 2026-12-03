import client from './client';

export const authApi = {
  async register({ name, email, password }) {
    const res = await client.post('/auth/register', { name, email, password });
    return res.data;
  },

  async login({ email, password }) {
    // FastAPI OAuth2PasswordRequestForm expects form-urlencoded with username and password
    const params = new URLSearchParams();
    params.append('username', email);
    params.append('password', password);

    const res = await client.post('/auth/login', params, {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    });
    return res.data; // { access_token, token_type }
  },

  async getMe() {
    const res = await client.get('/auth/me');
    return res.data; // { id, name, email, role }
  },

  async updateMe({ name, email }) {
    const res = await client.patch('/auth/me', { name, email });
    return res.data;
  },
};
