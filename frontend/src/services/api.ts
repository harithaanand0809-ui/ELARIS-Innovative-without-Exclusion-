import axios from 'axios';

const DEFAULT_PROD_API_URL = 'https://elaris-backend-qwfk.onrender.com/api';
const isVercelOrigin =
  typeof window !== 'undefined' && window.location.hostname.endsWith('.vercel.app');

export const API_BASE_URL = (
  import.meta.env.VITE_API_URL || (isVercelOrigin ? DEFAULT_PROD_API_URL : '/api')
).replace(/\/+$/, '');
export const BACKEND_ORIGIN = /^https?:\/\//i.test(API_BASE_URL)
  ? API_BASE_URL.replace(/\/api(?:\/v\d+)?$/i, '').replace(/\/+$/, '')
  : '';

/** Extract a human-readable string from flat or nested API/gateway error payloads. */
const extractErrorText = (val: unknown): string => {
  if (!val) return '';
  if (typeof val === 'string') return val.trim();
  if (Array.isArray(val)) return val.map(extractErrorText).filter(Boolean).join('; ');
  if (typeof val === 'object') {
    const obj = val as Record<string, unknown>;
    const nested =
      extractErrorText(obj.message) ||
      extractErrorText(obj.error) ||
      extractErrorText(obj.msg) ||
      extractErrorText(obj.details);
    if (nested) return nested;
    if (typeof obj.code === 'string' && obj.code) return `Request failed (${obj.code})`;
    try {
      return JSON.stringify(obj);
    } catch {
      return '';
    }
  }
  return String(val);
};

/** Resolve an API endpoint path against the configured backend base URL. */
export const resolveApiUrl = (path: string): string => {
  if (!path) return API_BASE_URL;
  if (/^https?:\/\//i.test(path)) return path;
  const clean = path.startsWith('/') ? path : `/${path}`;
  const withoutPrefix = clean.replace(/^\/api(?=\/|$)/, '');
  return `${API_BASE_URL}${withoutPrefix}`;
};

/** Resolve backend-hosted upload or API URLs while preserving absolute URLs. */
export const resolveBackendUrl = (url?: string | null): string => {
  if (!url) return '';
  if (/^(https?:|blob:|data:)/i.test(url)) return url;
  const clean = url.startsWith('/') ? url : `/${url}`;
  if (clean === '/api' || clean.startsWith('/api/')) return resolveApiUrl(clean);
  if (clean.startsWith('/uploads/')) return `${BACKEND_ORIGIN}${clean}`;
  return url;
};

// Centralized Axios API client
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request Interceptor: Attach authentication token or user fallback headers
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('elaris_token');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // Attach contextual headers for seamless development and role routing
    const savedUser = localStorage.getItem('elaris_user');
    if (savedUser && config.headers) {
      try {
        const u = JSON.parse(savedUser);
        const uid = u.userId || u.id;
        if (uid) {
          config.headers['x-user-id'] = uid;
          config.headers['x-student-id'] = uid;
          if (u.role && (u.role.includes('admin') || u.role === 'moderator')) {
            config.headers['x-admin-id'] = uid;
            config.headers['x-admin-role'] = u.role;
          }
        }
      } catch (e) {
        // ignore parse errors
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: Standardized error parsing (never coerce error objects into [object Object])
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const data = error.response?.data;
    const status = error.response?.status;
    const serverMsg =
      extractErrorText(data?.error) ||
      extractErrorText(data?.message) ||
      (typeof data === 'string' && !data.trim().startsWith('<') ? data.trim() : '');
    const message =
      serverMsg ||
      (status && status >= 500
        ? `Server error (HTTP ${status}). Please verify the ELARIS backend server is running and try again.`
        : extractErrorText(error.message)) ||
      'Network request failed';
    console.error('[API Error]:', message);
    return Promise.reject(new Error(message));
  }
);

export default api;
