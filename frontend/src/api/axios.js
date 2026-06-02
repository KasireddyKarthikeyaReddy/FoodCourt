import axios from 'axios';

const API = axios.create({
  baseURL: 'https://foodcourt-55zq.onrender.com/api',
  headers: { 'Content-Type': 'application/json' },
});

// Attach JWT to every request if available
API.interceptors.request.use((config) => {
  const token = localStorage.getItem('fc_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Global response error handler
API.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('fc_token');
      localStorage.removeItem('fc_user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default API;
