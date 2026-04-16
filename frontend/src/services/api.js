import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
});

// --- Matéria-Prima ---
export const getMateriaPrima = () => api.get('/materia-prima');
export const getMateriaPrimaById = (id) => api.get(`/materia-prima/${id}`);
export const createMateriaPrima = (data) => api.post('/materia-prima', data);
export const updateMateriaPrima = (id, data) => api.put(`/materia-prima/${id}`, data);
export const deleteMateriaPrima = (id) => api.delete(`/materia-prima/${id}`);
export const getQRCode = (id) => api.get(`/materia-prima/${id}/qrcode`);

// --- Stocks ---
export const getStocks = (params) => api.get('/stocks', { params });
export const getStocksResumo = () => api.get('/stocks/resumo');
export const getStocksByMaterial = (id) => api.get(`/stocks/materia-prima/${id}`);
export const createMovimentacao = (data) => api.post('/stocks', data);

export default api;
