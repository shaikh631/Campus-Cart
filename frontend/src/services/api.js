import axios from 'axios';

const isVercelHost = typeof window !== 'undefined' && window.location.hostname.endsWith('.vercel.app');
const baseURL = import.meta.env.DEV || isVercelHost
  ? '/api/v1'
  : import.meta.env.VITE_API_BASE_URL || '/api/v1';

const api = axios.create({
  baseURL,
  withCredentials: true
});

api.interceptors.response.use(
  (response) => response,
  (error) => Promise.reject(error.response?.data || { success: false, message: 'Network error' })
);

export default api;
