import { api } from "@/api/client";
import type { ApiSuccess, AuthSession } from "@/api/types";

export async function login(input: { email: string; password: string }) {
  const { data } = await api.post<ApiSuccess<AuthSession>>("/auth/login", input);
  return data;
}
