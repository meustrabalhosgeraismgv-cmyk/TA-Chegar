import axios from 'axios';

export const API_BASE = import.meta.env.VITE_API_URL ?? '';

const api = axios.create({
  baseURL: `${API_BASE}/api`,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('tce_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const protectedPath = ['/portal', '/operacoes', '/estafeta'].some((path) =>
      window.location.pathname.startsWith(path)
    );
    if (status === 401 && protectedPath) {
      localStorage.removeItem('tce_token');
      localStorage.removeItem('tce_user');
      window.location.href = '/entrar';
    }
    return Promise.reject(error);
  }
);

export const getErrorMessage = (error: unknown, fallback = 'Ocorreu um erro. Tente novamente.') => {
  if (axios.isAxiosError(error)) {
    return (error.response?.data as { message?: string } | undefined)?.message || fallback;
  }
  return fallback;
};

export default api;
