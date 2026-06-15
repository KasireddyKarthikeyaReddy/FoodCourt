import axios from 'axios';

// ── Base URL Resolution ───────────────────────────────────────────────────────
//
//  Priority order:
//  1. VITE_API_URL env variable  — set in Vercel dashboard OR .env.production
//  2. Render production URL      — hard-coded safety net for production builds
//  3. localhost:5000/api         — local development fallback
//
//  WHY a hard-coded fallback:
//    Vite bakes env vars at BUILD time. If VITE_API_URL is not set in Vercel's
//    environment variable dashboard and the .env.production file isn't read,
//    import.meta.env.VITE_API_URL will be undefined — and the request will hit
//    the Vercel domain itself (/api → "Route not found: POST /auth/send-otp").
//    The explicit fallback chain below prevents this.

const RENDER_URL = 'https://foodcourt-55zq.onrender.com/api';
const LOCAL_URL  = 'http://localhost:5000/api';

// In production builds, import.meta.env.MODE === 'production'
const resolvedBaseURL = (() => {
  const fromEnv = import.meta.env.VITE_API_URL;

  if (fromEnv && fromEnv.trim() !== '') {
    console.log('[API] Base URL from VITE_API_URL:', fromEnv);
    return fromEnv;
  }

  // No env var — use mode-based fallback
  const isProduction = import.meta.env.PROD; // true when built with `vite build`
  const fallback = isProduction ? RENDER_URL : LOCAL_URL;
  console.warn(`[API] VITE_API_URL not set — falling back to ${isProduction ? 'RENDER' : 'LOCAL'}: ${fallback}`);
  return fallback;
})();

const API = axios.create({
  baseURL: resolvedBaseURL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 60000, // 60-second timeout — accounts for Render cold-start (up to 50s)
});

// ── Request interceptor: attach JWT + log endpoint ───────────────────────────
API.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('fc_token');
    if (token) config.headers.Authorization = `Bearer ${token}`;

    // Debug logging — visible in browser console
    console.log(`[API] ${config.method?.toUpperCase()} ${config.baseURL}${config.url}`);

    return config;
  },
  (error) => Promise.reject(error)
);

// ── Response interceptor: handle 401 + timeout + network errors ──────────────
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

    // Network error (server completely unreachable / CORS blocked)
    if (!error.response && error.request) {
      console.error('[API] Network error — no response received. Possible causes: CORS, server down, wrong URL');
      console.error('[API] Requested URL:', error.config?.baseURL + error.config?.url);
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
