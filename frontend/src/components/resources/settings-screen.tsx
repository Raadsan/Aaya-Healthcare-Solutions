"use client";

import { FormEvent, useEffect, useState } from "react";

import { apiErrorMessage } from "@/api/errors";
import { sendForm } from "@/api/http";
import type { Branding } from "@/api/types";
import { CompanyLogo, useBranding } from "@/components/brand/branding";
import { PageHeading } from "@/components/data/data-table";
import { useAccess } from "@/components/shell/app-state";
import { Button } from "@/components/ui/button";
import { HexColorPicker } from "@/components/ui/hex-color-picker";
import { Input } from "@/components/ui/input";

export function SettingsScreen() {
  const access = useAccess("config", "settings");
  const { branding, refreshBranding } = useBranding();
  const [companyName, setCompanyName] = useState("");
  const [primaryColor, setPrimaryColor] = useState("#3c9a62");
  const [secondaryColor, setSecondaryColor] = useState("#f4f4f5");
  const [logo, setLogo] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (!branding) return;
    setCompanyName(branding.companyName);
    setPrimaryColor(branding.primaryColor);
    setSecondaryColor(branding.secondaryColor);
  }, [branding]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    const body = new FormData();
    body.set("companyName", companyName);
    body.set("primaryColor", primaryColor);
    body.set("secondaryColor", secondaryColor);
    if (logo) body.set("logo", logo);
    try {
      await sendForm<Branding>("put", "/settings", body);
      setLogo(null);
      await refreshBranding();
    } catch (caught) {
      setError(apiErrorMessage(caught));
    } finally {
      setPending(false);
    }
  }

  if (!access.canView) return <p className="text-sm text-muted-foreground">You do not have access to settings.</p>;

  return (
    <section className="max-w-xl">
      <PageHeading title="Settings" description="Company name, logo, and colors are used on the sign-in page and the sidebar." />
      <form className="grid gap-4" onSubmit={onSubmit}>
        <div className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
          <p className="text-sm font-medium">Logo preview</p>
          <p className="mt-1 text-sm text-muted-foreground">Upload a 320×96 pixel PNG, JPG, or WEBP. It is shown at 160×48 so every logo stays the same size.</p>
          <div className="mt-3">
            <CompanyLogo />
          </div>
        </div>
        <label className="grid gap-1.5 text-sm font-medium">
          Company name
          <Input value={companyName} required minLength={2} maxLength={80} disabled={!access.canUpdate} onChange={(event) => setCompanyName(event.target.value)} />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <HexColorPicker
            label="Primary color"
            value={primaryColor}
            disabled={!access.canUpdate}
            onChange={setPrimaryColor}
          />
          <HexColorPicker
            label="Secondary color"
            value={secondaryColor}
            disabled={!access.canUpdate}
            onChange={setSecondaryColor}
          />
        </div>

        {/* Live Theme Preview */}
        <div className="rounded-xl border bg-card p-4 ring-1 ring-foreground/10 space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Theme live preview
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              className="rounded-lg px-4 py-2 text-xs font-semibold text-white shadow-xs"
              style={{ backgroundColor: primaryColor }}
            >
              Primary button
            </button>
            <button
              type="button"
              className="rounded-lg border px-4 py-2 text-xs font-semibold shadow-xs"
              style={{
                backgroundColor: secondaryColor,
                color: secondaryColor.toLowerCase() === "#f4f4f5" ? "#18181b" : "#ffffff",
                borderColor: primaryColor,
              }}
            >
              Secondary element
            </button>
            <div
              className="rounded-lg px-3 py-1.5 text-xs font-medium"
              style={{
                backgroundColor: `${primaryColor}15`,
                color: primaryColor,
              }}
            >
              Active menu preview
            </div>
            <div className="flex items-end gap-1 h-7">
              <span className="w-3 rounded-t-sm h-4" style={{ backgroundColor: primaryColor }} />
              <span className="w-3 rounded-t-sm h-7" style={{ backgroundColor: secondaryColor }} />
              <span className="w-3 rounded-t-sm h-5" style={{ backgroundColor: primaryColor }} />
            </div>
          </div>
        </div>
        <label className="grid gap-1.5 text-sm font-medium">
          Replace logo
          <input
            className="text-sm"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            disabled={!access.canUpdate}
            onChange={(event) => setLogo(event.target.files?.[0] ?? null)}
          />
          <span className="font-normal text-muted-foreground">A new 320×96 logo is required to replace the current one. Saving without a file keeps the logo that is already stored.</span>
        </label>
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        {access.canUpdate ? (
          <div>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving..." : "Save"}
            </Button>
          </div>
        ) : null}
      </form>
    </section>
  );
}
