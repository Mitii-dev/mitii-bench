import axios from "axios";
import { clearAuth, readAuth } from "../auth/storage.js";
import { API_BASE_URL } from "./config.js";

const client = axios.create({ baseURL: API_BASE_URL });

const unauthorizedListeners = new Set();

/** Called after any 401 response; returns an unsubscribe function. */
export function onUnauthorized(listener) {
  unauthorizedListeners.add(listener);
  return () => unauthorizedListeners.delete(listener);
}

client.interceptors.request.use((config) => {
  const token = readAuth()?.accessToken;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

client.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      clearAuth();
      for (const listener of unauthorizedListeners) listener();
    }
    return Promise.reject(error);
  },
);

/** Human-readable message from an axios error (API `message` when present). */
export function errorMessage(error, fallback = "Something went wrong") {
  return error?.response?.data?.message || (error?.response ? fallback : "Network error. Please try again.");
}

export default client;
