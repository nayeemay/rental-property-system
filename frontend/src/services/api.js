import axios from "axios";

const rawEnvUrl = import.meta.env.VITE_API_URL || "http://localhost:5001";
const normalizedBase = rawEnvUrl.replace(/\/+$/, "").endsWith("/api")
  ? rawEnvUrl.replace(/\/+$/, "")
  : `${rawEnvUrl.replace(/\/+$/, "")}/api`;

const api = axios.create({
  baseURL: normalizedBase,
});

api.interceptors.request.use((config) => {
  const token =
    localStorage.getItem("rentease_token") ||
    localStorage.getItem("token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;