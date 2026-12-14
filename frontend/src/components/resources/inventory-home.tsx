"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { useApp } from "@/components/shell/app-state";
import { panelHref } from "@/lib/access";

export function InventoryHome() {
  const router = useRouter();
  const { profile, ready } = useApp();

  useEffect(() => {
    if (!ready || !profile) return;
    const next = profile.menus.find(
      (menu) =>
        (menu.module || "ecommerce") === "inventory" &&
        menu.key !== "inventory" &&
        menu.canView &&
        menu.url &&
        !menu.url.endsWith("/create"),
    );
    if (next?.url) router.replace(panelHref(next.url));
  }, [profile, ready, router]);

  return <p className="text-sm text-muted-foreground">Loading inventory...</p>;
}
