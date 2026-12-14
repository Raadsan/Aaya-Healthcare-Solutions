import type { AuthSession } from "@/api/types";

const SESSION_KEY = "ecommerce.session";
const AUTH_COOKIE = "ecommerce.auth";
const AUTH_MAX_AGE = 60 * 60 * 24 * 7;

function writeAuthCookie(on: boolean) {
  if (typeof document === "undefined") return;
  document.cookie = on
    ? `${AUTH_COOKIE}=1; Path=/; SameSite=Lax; Max-Age=${AUTH_MAX_AGE}`
    : `${AUTH_COOKIE}=; Path=/; SameSite=Lax; Max-Age=0`;
}

export function readSession(): AuthSession | null {
  if (typeof window === "undefined") return null;

  const raw = window.localStorage.getItem(SESSION_KEY);
  if (!raw) {
    writeAuthCookie(false);
    return null;
  }

  try {
    const session = JSON.parse(raw) as AuthSession;
    if (!session?.token) {
      window.localStorage.removeItem(SESSION_KEY);
      writeAuthCookie(false);
      return null;
    }
    writeAuthCookie(true);
    return session;
  } catch {
    window.localStorage.removeItem(SESSION_KEY);
    writeAuthCookie(false);
    return null;
  }
}

export function saveSession(session: AuthSession) {
  window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  writeAuthCookie(true);
}

export function clearSession() {
  window.localStorage.removeItem(SESSION_KEY);
  writeAuthCookie(false);
}
