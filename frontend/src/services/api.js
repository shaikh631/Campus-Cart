import axios from 'axios';

const deployedApiBaseURL = 'https://campus-cart-94b7.onrender.com/api/v1';
const configuredApiBaseURL = import.meta.env.VITE_API_BASE_URL;
const baseURL = import.meta.env.DEV
  ? '/api/v1'
  : configuredApiBaseURL?.startsWith('https://')
    ? configuredApiBaseURL
    : deployedApiBaseURL;

const api = axios.create({
  baseURL,
  withCredentials: true
});

api.interceptors.response.use(
  (response) => response,
  (error) => Promise.reject(error.response?.data || { success: false, message: 'Network error' })
);

export default api;
