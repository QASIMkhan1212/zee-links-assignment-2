import axios from "axios";

// Set VITE_API_BASE_URL in a .env file to the backend server's LAN IP,
// e.g. http://192.168.1.50:8000, so phones/other devices on the same
// warehouse network can reach the backend. Defaults to localhost for
// development on the same machine as the backend.
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

const client = axios.create({
  baseURL: API_BASE_URL,
});

// Attach the stored auth token to every request automatically, so
// individual calls don't need to handle it themselves.
client.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Every error now comes back from the backend as
// { error: { code, message } } (see backend/errors.py). This pulls out
// just the message so callers can display it directly.
export const getErrorMessage = (err) =>
  err.response?.data?.error?.message || "Something went wrong. Please try again.";

export const register = (username, password) =>
  client.post("/api/auth/register", { username, password });

export const login = (username, password) =>
  client.post("/api/auth/login", { username, password });

export const getAssets = () => client.get("/api/assets");

export const searchAssets = (query) =>
  client.get("/api/assets/search", { params: { q: query } });

export const getAsset = (assetId) =>
  client.get(`/api/assets/${encodeURIComponent(assetId)}`);

export const createAsset = (formData) =>
  client.post("/api/assets", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });

// Edit an asset. formData may contain asset_id, category, photo (new file)
// and remove_photo ("true" to clear the existing photo).
export const updateAsset = (assetId, formData) =>
  client.put(`/api/assets/${encodeURIComponent(assetId)}`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });

export const deleteAsset = (assetId) =>
  client.delete(`/api/assets/${encodeURIComponent(assetId)}`);

export const imageUrl = (path) => `${API_BASE_URL}${path}`;

export default client;
