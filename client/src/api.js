import axios from "axios";

// In dev, "/api" is proxied to Express by vite.config.js.
// In production set VITE_API_URL (e.g. https://your-api.onrender.com/api)
const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || "/api" });

api.interceptors.request.use((cfg) => {
  const token = localStorage.getItem("token");
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

export const errorMessage = (e, fallback = "Something went wrong") =>
  e?.response?.data?.message || fallback;

export default api;
