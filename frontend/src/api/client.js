import axios from 'axios';

export const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/+$/, '');

const client = axios.create({
  baseURL: API_BASE,
  timeout: 25000,
});

client.interceptors.request.use((config) => {
  const token = localStorage.getItem('tradeskill_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

client.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && localStorage.getItem('tradeskill_token')) {
      localStorage.removeItem('tradeskill_token');
      localStorage.removeItem('tradeskill_user');
    }
    return Promise.reject(err);
  }
);

export default client;
