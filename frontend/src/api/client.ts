import axios from "axios";

import { apiBaseUrl } from "@/lib/api-origin";
import { clearSession, readSession } from "@/lib/session";

export const api = axios.create({
  baseURL: apiBaseUrl(),
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  config.baseURL = apiBaseUrl();
  const token = readSession()?.token;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  if (typeof FormData !== "undefined" && config.data instanceof FormData) {
    config.headers.delete("Content-Type");
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = String(error.config?.url ?? "");
    if (
      axios.isAxiosError(error) &&
      error.response?.status === 401 &&
      !url.includes("/auth/login") &&
      typeof window !== "undefined"
    ) {
      clearSession();
      if (window.location.pathname !== "/") window.location.assign("/");
    }
    return Promise.reject(error);
  },
);
