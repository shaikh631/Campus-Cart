import axios from 'axios';

const baseURL = import.meta.env.DEV
  ? '/api/v1'
  : import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

const api = axios.create({
  baseURL,
  withCredentials: true
});

api.interceptors.response.use(
  (response) => response,
  (error) => Promise.reject(error.response?.data || { success: false, message: 'Network error' })
);

export default api;
