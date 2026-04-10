import axios from 'axios';

const API_BASE = 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE,
  timeout: 30000,
});

export const getStats = () => api.get('/api/stats');
export const getModelInfo = () => api.get('/api/model-info');
export const predictSingle = (data) => api.post('/api/predict', data);
export const predictBatch = (file) => {
  const formData = new FormData();
  formData.append('file', file);
  return api.post('/api/batch', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};

export default api;
