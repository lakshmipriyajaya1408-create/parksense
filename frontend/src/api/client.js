import axios from 'axios';

const baseURL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';

const client = axios.create({
  baseURL,
  timeout: 30000,
});

// Request interceptor to inject JWT token
client.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('parksense_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor to handle session expiration
client.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Don't auto-redirect if trying to login
      const isLoginRequest = error.config.url?.includes('/auth/login');
      if (!isLoginRequest) {
        localStorage.removeItem('parksense_token');
        localStorage.removeItem('parksense_user');
        window.dispatchEvent(new Event('parksense:unauthorized'));
      }
    }
    return Promise.reject(error);
  }
);

export default client;
export { baseURL };
