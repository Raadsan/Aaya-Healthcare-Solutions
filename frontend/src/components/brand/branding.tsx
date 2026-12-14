"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

import { getData } from "@/api/http";
import type { Branding } from "@/api/types";

type BrandingState = {
  branding: Branding | null;
  refreshBranding: () => Promise<void>;
};

const BrandingContext = createContext<BrandingState | null>(null);

export const LOGO_FRAME = "h-12 w-40";

export function BrandingProvider({ children }: { children: ReactNode }) {
  const [branding, setBranding] = useState<Branding | null>(null);

  const refreshBranding = useCallback(async () => {
    const next = await getData<Branding>("/settings");
    setBranding(next);
  }, []);

  useEffect(() => {
    refreshBranding().catch(() => undefined);
  }, [refreshBranding]);

  useEffect(() => {
    if (!branding) return;
    const root = document.documentElement;
    root.style.setProperty("--primary", branding.primaryColor);
    root.style.setProperty("--sidebar-primary", branding.primaryColor);
    root.style.setProperty("--chart-1", branding.primaryColor);
    root.style.setProperty("--ring", branding.primaryColor);
    root.style.setProperty("--secondary", branding.secondaryColor);
    root.style.setProperty("--chart-2", branding.secondaryColor);
    document.title = branding.companyName;
  }, [branding]);

  return <BrandingContext.Provider value={{ branding, refreshBranding }}>{children}</BrandingContext.Provider>;
}

export function useBranding() {
  const value = useContext(BrandingContext);
  if (!value) throw new Error("useBranding must be used inside BrandingProvider");
  return value;
}

export function CompanyLogo({ align = "left" }: { align?: "left" | "center" }) {
  const { branding } = useBranding();
  const name = branding?.companyName || "Ecommerce";
  const placement = align === "center" ? "object-center" : "object-left";

  return (
    <div className={`flex ${LOGO_FRAME} items-center overflow-hidden ${align === "center" ? "justify-center" : ""}`}>
      {branding?.logoUrl ? (
        <img src={branding.logoUrl} alt={name} width={160} height={48} className={`h-12 w-40 object-contain ${placement}`} />
      ) : (
        <span className="truncate text-lg font-semibold tracking-tight">{name}</span>
      )}
    </div>
  );
}
