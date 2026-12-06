import axios from 'axios';

const rawApiUrl = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api').replace(/\/+$/, '');
const baseURL = rawApiUrl.endsWith('/api') ? rawApiUrl : `${rawApiUrl}/api`;

const api = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});

let lastWarmupAt = 0;
export const warmupApi = () => {
  const now = Date.now();
  if (now - lastWarmupAt < 60000) return;
  lastWarmupAt = now;
  api.get('/health').catch(() => {});
};

// Request interceptor to inject Sanctum auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('crm-token') || sessionStorage.getItem('crm-token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle deactivation and expired session redirects
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      const status = error.response.status;
      
      // Unauthorized or forbidden account deactivation
      if (status === 401 || (status === 403 && error.response.data?.message?.includes('désactivé'))) {
        localStorage.removeItem('crm-token');
        localStorage.removeItem('crm-user');
        sessionStorage.removeItem('crm-token');
        sessionStorage.removeItem('crm-user');
        // Avoid redirect loop if already on login page
        if (!window.location.pathname.includes('/login')) {
          window.location.href = '/login';
        }
      }
    }
    return Promise.reject(error);
  }
);

export default api;
