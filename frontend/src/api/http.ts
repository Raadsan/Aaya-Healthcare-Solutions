import { api } from "@/api/client";
import type { ApiSuccess, PageMeta } from "@/api/types";

export async function getList<T>(url: string, params?: Record<string, unknown>) {
  const response = await api.get<ApiSuccess<T[]>>(url, { params });
  return {
    rows: response.data.data ?? [],
    meta: response.data.meta ?? null,
  };
}

export async function getData<T>(url: string, params?: Record<string, unknown>) {
  const response = await api.get<ApiSuccess<T>>(url, { params });
  return response.data.data;
}

export async function sendForm<T>(method: "post" | "put", url: string, body: FormData) {
  const response = await api.request<ApiSuccess<T>>({ method, url, data: body });
  return response.data.data;
}

export async function sendJson<T>(method: "post" | "put" | "patch" | "delete", url: string, body?: unknown) {
  const response = await api.request<ApiSuccess<T>>({ method, url, data: body });
  return response.data.data;
}

export type { PageMeta };
