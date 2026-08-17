import axios from 'axios';

/**
 * API client configuration.
 *
 * ARCHITECTURE DECISION:
 * - In browser: uses relative URL `/api/v1` which is proxied by Next.js rewrites
 *   (next.config.ts: /api/* → http://localhost:4000/api/*).
 *   This means from browser's perspective ALL requests are same-origin (localhost:3001).
 *   → sameSite 'lax' cookies work perfectly, no CORS issues, no cross-origin.
 *
 * - On server (SSR/RSC): uses absolute URL to backend directly.
 *   Next.js rewrites only work for client-side requests.
 */
const isServer = typeof window === 'undefined';
const API_BASE_URL = isServer
  ? `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'}/api/v1`
  : '/api/v1'; // Relative → proxied by Next.js rewrites → same origin

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  // withCredentials not needed for same-origin requests (proxy handles it)
  // Cookies are sent automatically when same-origin
});

// Response interceptor — handle 401 with cookie-based refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        // Refresh: browser sends refreshToken cookie automatically (same-origin via proxy)
        await api.post('/auth/refresh', {});

        // Retry original request — new accessToken cookie is set by backend
        return api(originalRequest);
      } catch {
        // Refresh failed — redirect to login
        if (typeof window !== 'undefined') {
          window.location.href = '/login';
        }
      }
    }

    return Promise.reject(error);
  },
);

export default api;
