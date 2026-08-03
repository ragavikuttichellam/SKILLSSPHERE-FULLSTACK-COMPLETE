import axios from 'axios';

const api = axios.create({
  // In dev, relative '/api/v1' works via the Vite proxy (same origin).
  // In production, frontend (Vercel) and backend (Render/Railway) are on
  // different domains, so VITE_API_URL must point at the full backend URL,
  // e.g. https://skillsphere-api.onrender.com/api/v1
  baseURL: import.meta.env.VITE_API_URL || '/api/v1',
  withCredentials: true, // sends httpOnly accessToken/refreshToken cookies
});

// In-memory access token — used as a fallback Authorization header for
// clients/environments where the cookie approach doesn't apply cleanly
// (kept in sync by authSlice after login/refresh).
let inMemoryAccessToken = null;
export const setAccessToken = (token) => {
  inMemoryAccessToken = token;
};
export const getAccessToken = () => inMemoryAccessToken;

api.interceptors.request.use((config) => {
  if (inMemoryAccessToken) {
    config.headers.Authorization = `Bearer ${inMemoryAccessToken}`;
  }
  return config;
});

// Queue concurrent requests that hit a 401 while a single refresh is in flight,
// instead of firing /refresh once per failed request.
let isRefreshing = false;
let pendingQueue = [];

function resolveQueue(error, token = null) {
  pendingQueue.forEach(({ resolve, reject }) => (error ? reject(error) : resolve(token)));
  pendingQueue = [];
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const { config, response } = error;
    const isAuthEndpoint = config?.url?.includes('/auth/login') || config?.url?.includes('/auth/refresh');

    if (response?.status !== 401 || isAuthEndpoint || config._retried) {
      return Promise.reject(error);
    }

    if (isRefreshing) {
      // Another request already triggered a refresh — wait for it to finish.
      return new Promise((resolve, reject) => {
        pendingQueue.push({ resolve, reject });
      }).then((newToken) => {
        config._retried = true;
        config.headers.Authorization = `Bearer ${newToken}`;
        return api(config);
      });
    }

    isRefreshing = true;
    try {
      const { data } = await api.post('/auth/refresh');
      const newToken = data.data.accessToken;
      setAccessToken(newToken);
      resolveQueue(null, newToken);
      config._retried = true;
      config.headers.Authorization = `Bearer ${newToken}`;
      return api(config);
    } catch (refreshError) {
      resolveQueue(refreshError);
      setAccessToken(null);
      // Refresh failed — the session is truly over. Let calling code (authSlice)
      // decide what to do (usually: redirect to /login).
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  }
);

export default api;
