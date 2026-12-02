import axios from 'axios';

// Centralized Axios API client
const api = axios.create({
  baseURL: '/api',
  timeout: 15000,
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

// Response Interceptor: Standardized error parsing
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const serverMsg = error.response?.data?.error || error.response?.data?.message;
    const status = error.response?.status;
    const message =
      serverMsg ||
      (status && status >= 500
        ? `Server error (HTTP ${status}). Please verify the ELARIS backend server is running and try again.`
        : error.message) ||
      'Network request failed';
    console.error('[API Error]:', message);
    return Promise.reject(new Error(message));
  }
);

export default api;
