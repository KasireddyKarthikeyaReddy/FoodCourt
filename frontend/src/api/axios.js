import axios from 'axios';

/**
 * Central Axios instance for FoodCourt API.
 *
 * BASE URL RESOLUTION (in priority order):
 *  1. VITE_API_URL  — set via frontend/.env (dev) or frontend/.env.production (prod)
 *  2. /api          — fallback relative path (works when frontend & backend share same origin)
 *
 * WHY NOT hardcode the Render URL here:
 *  The Render free tier spins down after 15 min of inactivity and takes 30-60 s to cold-start.
 *  Hardcoding the production URL in dev means every local request hits the sleeping server,
 *  hangs forever (no timeout configured), and the loading spinner never resets.
 */
const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: { 'Content-Type': 'application/json' },
  timeout: 60000, // 15-second timeout — prevents infinite "Sending OTP..." hang
});

// ── Request interceptor: attach JWT if present ──────────────────────────────
API.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('fc_token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error)
);

// ── Response interceptor: handle 401 + timeout errors ──────────────────────
API.interceptors.response.use(
  (res) => res,
  (error) => {
    // Session expired / unauthorized — clear local auth state
    if (error.response?.status === 401) {
      localStorage.removeItem('fc_token');
      localStorage.removeItem('fc_user');
      // Only redirect if not already on an auth page
      if (!window.location.pathname.startsWith('/login') &&
          !window.location.pathname.startsWith('/register')) {
        window.location.href = '/login';
      }
    }

    // Timeout — give a human-readable message
    if (error.code === 'ECONNABORTED' || error.message?.includes('timeout')) {
      error.response = {
        data: {
          success: false,
          message: 'Request timed out. The server may be starting up — please try again in a moment.',
        },
      };
    }

    // Network error (server completely unreachable)
    if (!error.response && error.request) {
      error.response = {
        data: {
          success: false,
          message: 'Cannot reach the server. Check your connection or try again later.',
        },
      };
    }

    return Promise.reject(error);
  }
);

export default API;
