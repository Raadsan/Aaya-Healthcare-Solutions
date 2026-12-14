"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { io, type Socket } from "socket.io-client";

import { getData, getList } from "@/api/http";
import type { AccessFlags, MenuAccess, Profile } from "@/api/types";
import { emptyAccess } from "@/lib/access";
import { readSession } from "@/lib/session";

export type LiveOrder = {
  id: number;
  orderNumber: string;
  status: string;
  total: number;
  createdAt: string;
  customer?: { name?: string | null } | null;
  delivery?: { status?: string | null } | null;
};

export type LiveNotice = {
  id: number;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
};

type AppState = {
  profile: Profile | null;
  ready: boolean;
  profileError: string | null;
  search: string;
  setSearch: (value: string) => void;
  theme: "light" | "dark";
  toggleTheme: () => void;
  notices: LiveNotice[];
  unread: number;
  refreshProfile: () => Promise<void>;
  markNoticeRead: (id: number) => void;
};

const AppContext = createContext<AppState | null>(null);
const THEME_KEY = "ecommerce.theme";

function apiOrigin() {
  return (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api").replace(/\/api\/?$/, "");
}

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [ready, setReady] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [notices, setNotices] = useState<LiveNotice[]>([]);
  const [unread, setUnread] = useState(0);

  async function refreshProfile() {
    const data = await getData<Profile>("/auth/me");
    setProfile(data);
  }

  useEffect(() => {
    const stored = window.localStorage.getItem(THEME_KEY) === "dark" ? "dark" : "light";
    setTheme(stored);
    document.documentElement.classList.toggle("dark", stored === "dark");
    refreshProfile()
      .then(() => setProfileError(null))
      .catch(() => setProfileError("Could not load your account."))
      .finally(() => setReady(true));
    getList<LiveNotice>("/notifications", { page: 1, limit: 5 })
      .then((result) => {
        setNotices(result.rows);
        setUnread(result.meta?.unread ?? 0);
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    const token = readSession()?.token;
    if (!token) return;
    const socket: Socket = io(apiOrigin(), { auth: { token } });
    socket.on("notification:new", (notice: LiveNotice) => {
      setNotices((current) => [notice, ...current].slice(0, 5));
      setUnread((current) => current + 1);
      window.dispatchEvent(new CustomEvent("shop:notification", { detail: notice }));
    });
    socket.on("order:created", (order: LiveOrder) => {
      window.dispatchEvent(new CustomEvent("shop:order", { detail: { type: "created", order } }));
    });
    socket.on("order:updated", (order: LiveOrder) => {
      window.dispatchEvent(new CustomEvent("shop:order", { detail: { type: "updated", order } }));
    });
    socket.on("request:updated", (request: { id: number; status: string }) => {
      window.dispatchEvent(new CustomEvent("shop:request", { detail: request }));
    });
    return () => {
      socket.close();
    };
  }, [profile?.user.id]);

  const value = useMemo<AppState>(
    () => ({
      profile,
      ready,
      profileError,
      search,
      setSearch,
      theme,
      toggleTheme: () => {
        const next = theme === "dark" ? "light" : "dark";
        setTheme(next);
        document.documentElement.classList.toggle("dark", next === "dark");
        window.localStorage.setItem(THEME_KEY, next);
      },
      notices,
      unread,
      refreshProfile,
      markNoticeRead: (id) => {
        setNotices((current) => current.map((item) => (item.id === id ? { ...item, isRead: true } : item)));
        setUnread((current) => Math.max(0, current - 1));
      },
    }),
    [notices, profile, profileError, ready, search, theme, unread],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const value = useContext(AppContext);
  if (!value) throw new Error("useApp must be used inside the dashboard");
  return value;
}

export function useAccess(menuKey: string, submenuKey?: string): AccessFlags {
  const { profile } = useApp();
  const menus = profile?.menus ?? [];
  const menu = menus.find((item) => item.key === menuKey);
  if (!submenuKey) return menu ?? emptyAccess;
  const nested = menu?.submenus.find((item) => item.key === submenuKey);
  if (nested) return nested;
  return menus.find((item) => item.key === submenuKey) ?? emptyAccess;
}

export function useMenus(): MenuAccess[] {
  return useApp().profile?.menus ?? [];
}
