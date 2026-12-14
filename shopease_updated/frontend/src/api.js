import axios from "axios";

// Requests go through Vite's /api proxy during development. This avoids
// CORS errors when Vite chooses port 5174 instead of 5173.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api",
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export default api;
