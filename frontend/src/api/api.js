import axios from 'axios';
import { getSession, isSupabaseConfigured, supabase } from './supabaseClient';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
});

const attachHeader = (config, key, val) => {
  if (config.headers && typeof config.headers.set === 'function') {
    config.headers.set(key, val);
  } else {
    config.headers = config.headers || {};
    config.headers[key] = val;
  }
};

const getFreshSupabaseToken = async (forceRefresh = false) => {
  if (!isSupabaseConfigured() || !supabase) return null;

  if (forceRefresh) {
    const { data, error } = await supabase.auth.refreshSession();
    if (!error && data?.session?.access_token) {
      return data.session.access_token;
    }
    return null;
  }

  const { data } = await supabase.auth.getSession();
  const session = data?.session;
  if (!session) return null;

  const nowSec = Math.floor(Date.now() / 1000);
  if (session.expires_at && session.expires_at - nowSec < 60) {
    const { data: refreshed } = await supabase.auth.refreshSession();
    if (refreshed?.session?.access_token) {
      return refreshed.session.access_token;
    }
  }
  return session.access_token || null;
};

api.interceptors.request.use(async (config) => {
  if (isSupabaseConfigured() && supabase) {
    const token = await getFreshSupabaseToken(false);
    if (token) {
      attachHeader(config, 'Authorization', `Bearer ${token}`);
    }
  } else {
    const { data } = await getSession();
    const demoId = data?.session?.user?.id;
    if (demoId) {
      attachHeader(config, 'X-Demo-User-Id', demoId);
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      isSupabaseConfigured() &&
      supabase
    ) {
      originalRequest._retry = true;
      const freshToken = await getFreshSupabaseToken(true);
      if (freshToken) {
        attachHeader(originalRequest, 'Authorization', `Bearer ${freshToken}`);
        return api(originalRequest);
      }
      if (error.response?.data?.code === 'AUTH_INVALID') {
        await supabase.auth.signOut();
      }
    }
    return Promise.reject(error);
  }
);

const modeQuery = (mode) => (mode ? `?mode=${encodeURIComponent(mode)}` : '');

export const getHealth = () => api.get('/health');
export const getConfig = () => api.get('/config');
export const setConfig = (mode, clear = false) => api.post('/config', { mode, clear });

export const uploadCSV = (formData, mode) => {
  if (mode && !formData.has('mode')) {
    formData.append('mode', mode);
  }
  return api.post('/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};

export const uploadCSVText = (csv, mode) => api.post('/upload', { csv, mode });
export const getData = (mode) => api.get(`/data${modeQuery(mode)}`);
export const clearData = (mode) => api.post('/data/clear', { mode });
export const getSampleData = (mode) => api.get(`/data/sample?mode=${encodeURIComponent(mode || 'residential')}`);
export const getMetrics = (mode) => api.get(`/metrics${modeQuery(mode)}`);

export const predict = (mode) => api.post('/predict', { mode });
export const compareModels = (mode) => api.get(`/models/compare${modeQuery(mode)}`);

export const getSuggestions = (mode) => api.get(`/suggestions${modeQuery(mode)}`);
export const getBreakdown = (mode) => api.get(`/breakdown?mode=${encodeURIComponent(mode || 'residential')}`);
export const getApplianceDB = (mode) => api.get(`/appliance-db?mode=${encodeURIComponent(mode || 'residential')}`);

export const calculateBill = (data) => api.post('/bill/breakdown', data);
export const calculateEquipment = (data) => api.post('/equipment/calculate', data);

export default api;
