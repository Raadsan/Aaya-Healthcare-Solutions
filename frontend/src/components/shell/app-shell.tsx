"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";

import { useSession } from "@/hooks/use-session";
import { accessForPath, emptyAccess, panelHref } from "@/lib/access";
import { AppStateProvider, useApp } from "@/components/shell/app-state";
import { Sidebar } from "@/components/shell/sidebar";
import { Topbar } from "@/components/shell/topbar";

function ShellFrame({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { profile, profileError, ready } = useApp();
  const isProfile = pathname === "/profile";
  const isHome = pathname === "/dashboard";
  const isConfigHub = pathname === "/auth" || pathname === "/config";
  const access = profile ? accessForPath(profile.menus, pathname) : emptyAccess;
  const blocked = !isProfile && !isHome && !isConfigHub && !access.canView;

  useEffect(() => {
    if (!ready) return;
    if (!profile) {
      router.replace("/");
      return;
    }
    if (isProfile || isHome) return;
    if (isConfigHub) {
      const firstAuth = profile.menus.find(
        (menu) => (menu.module || "ecommerce") === "auth" && menu.canView && menu.url && menu.url !== "/auth",
      );
      const next = firstAuth?.url ? panelHref(firstAuth.url) : "/dashboard";
      if (next !== pathname) router.replace(next);
      return;
    }
    if (access.canView) return;
    const first = profile.menus.find((menu) => menu.canView && menu.url);
    const next = first?.url ? panelHref(first.url) : "/dashboard";
    if (next !== pathname) router.replace(next);
  }, [access.canView, isConfigHub, isHome, isProfile, pathname, profile, ready, router]);

  if (!ready) {
    return <main className="flex min-h-svh items-center justify-center text-sm text-muted-foreground">Loading...</main>;
  }

  if (!profile) {
    return (
      <main className="flex min-h-svh items-center justify-center text-sm text-muted-foreground">
        {profileError || "You need to sign in."}
      </main>
    );
  }

  return (
    <div className="min-h-svh bg-muted/30">
      <Sidebar />
      <div className="ml-64 flex min-h-svh flex-col">
        <Topbar />
        <main className="flex-1 p-6">
          {blocked ? <p className="text-sm text-muted-foreground">You do not have permission to open this page.</p> : children}
        </main>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const session = useSession();
  const router = useRouter();

  useEffect(() => {
    if (session === null) router.replace("/");
  }, [router, session]);

  if (!session) return null;

  return (
    <AppStateProvider>
      <ShellFrame>{children}</ShellFrame>
    </AppStateProvider>
  );
}
