import axios from 'axios';

export const TOKEN_STORAGE_KEY = 'skillswap_token';

const rawBaseUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const API_BASE_URL = rawBaseUrl.replace(/\/+$/, '').replace(/\/api$/, '');

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach JWT access token from localStorage to outgoing requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function getApiErrorMessage(err, fallback = 'Something went wrong. Please try again.') {
  if (axios.isAxiosError(err)) {
    return err.response?.data?.message || err.message || fallback;
  }
  return err?.message || fallback;
}

export default api;
