import axios from 'axios';
import toast from 'react-hot-toast';

// Create axios instance
const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL,
  timeout: 10000,
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    
    const errorMessage = error.response?.data?.message || error.message || 'An error occurred';
    toast.error(errorMessage);
    
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  sendOTP: (data) => api.post('/api/auth/send-otp', data),
  verifyOTP: (data) => api.post('/api/auth/verify-otp', data),
  register: (data) => api.post('/api/auth/register', data),
  login: (data) => api.post('/api/auth/login', data),
  logout: () => api.post('/api/auth/logout'),
  getProfile: () => api.get('/api/auth/profile'),
  refreshToken: () => api.post('/api/auth/refresh-token'),
  validateToken: () => api.get('/api/auth/validate-token'),
};

// Records API
export const recordsAPI = {
  getPatientRecords: (patientId, params) => api.get(`/api/records/patient/${patientId}`, { params }),
  uploadRecord: (data) => api.post('/api/records/upload', data),
  getRecordDetails: (recordId) => api.get(`/api/records/${recordId}`),
  downloadFile: (recordId, fileHash) => api.get(`/api/records/${recordId}/download/${fileHash}`, { responseType: 'blob' }),
  grantAccess: (data) => api.post('/api/records/grant-access', data),
  revokeAccess: (data) => api.post('/api/records/revoke-access', data),
  getStats: () => api.get('/api/records/stats'),
};

// Users API
export const usersAPI = {
  getHospitals: () => api.get('/api/users/hospitals'),
  updateProfile: (data) => api.put('/api/users/profile', data),
  getPermissions: () => api.get('/api/users/permissions'),
};

export default api;