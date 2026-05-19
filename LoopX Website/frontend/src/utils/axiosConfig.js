// Centralised Axios instance.
// All API calls go through this to keep one baseURL, one interceptor pipeline,
// and a single place to attach auth headers later.
import axios from 'axios';

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://127.0.0.1:3000',
  headers: { 'Content-Type': 'application/json' },
});

// Normalise backend error messages so components can show one consistent string.
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const data = err.response?.data;
    err.displayMessage =
      data?.details || data?.error || data?.message ||
      (typeof data === 'string' ? data : null) ||
      err.message ||
      'Network error';
    return Promise.reject(err);
  }
);

export default api;
