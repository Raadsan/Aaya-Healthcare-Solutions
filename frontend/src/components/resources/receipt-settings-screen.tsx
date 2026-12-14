"use client";

import { FormEvent, useEffect, useState } from "react";

import { apiErrorMessage } from "@/api/errors";
import { getData, sendForm } from "@/api/http";
import { PageHeading } from "@/components/data/data-table";
import { useAccess } from "@/components/shell/app-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { resolveImageUrl } from "@/lib/format";

type PhoneRow = { label: string; number: string };

type ReceiptSettings = {
  companyName: string;
  logoUrl: string | null;
  vatNumber?: string;
  address?: string;
  phones?: PhoneRow[];
  footerMessage?: string;
  receiptEmail?: string;
};

export function ReceiptSettingsScreen() {
  const access = useAccess("receipt-settings");
  const [companyName, setCompanyName] = useState("");
  const [vatNumber, setVatNumber] = useState("");
  const [address, setAddress] = useState("");
  const [phones, setPhones] = useState<PhoneRow[]>([{ label: "", number: "" }]);
  const [footerMessage, setFooterMessage] = useState("");
  const [receiptEmail, setReceiptEmail] = useState("");
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [logo, setLogo] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function load() {
    const data = await getData<ReceiptSettings>("/settings");
    setCompanyName(data.companyName || "");
    setVatNumber(data.vatNumber || "");
    setAddress(data.address || "");
    setPhones(data.phones?.length ? data.phones : [{ label: "", number: "" }]);
    setFooterMessage(data.footerMessage || "");
    setReceiptEmail(data.receiptEmail || "");
    setLogoUrl(data.logoUrl);
  }

  useEffect(() => {
    load().catch((caught) => setError(apiErrorMessage(caught)));
  }, []);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    const body = new FormData();
    body.set("companyName", companyName);
    body.set("vatNumber", vatNumber);
    body.set("address", address);
    body.set("footerMessage", footerMessage);
    body.set("receiptEmail", receiptEmail);
    body.set("phones", JSON.stringify(phones.filter((phone) => phone.number.trim())));
    if (logo) body.set("logo", logo);
    try {
      const updated = await sendForm<ReceiptSettings>("put", "/settings/receipt", body);
      setLogo(null);
      setLogoUrl(updated.logoUrl);
    } catch (caught) {
      setError(apiErrorMessage(caught));
    } finally {
      setPending(false);
    }
  }

  if (!access.canView) return <p className="text-sm text-muted-foreground">You do not have access to receipt settings.</p>;

  const canEdit = access.canUpdate;

  return (
    <section className="grid gap-6 lg:grid-cols-[1fr_280px]">
      <form className="grid gap-4" onSubmit={onSubmit}>
        <PageHeading
          title="Receipt settings"
          description="Public information printed on the customer receipt."
          action={
            canEdit ? (
              <Button type="submit" disabled={pending}>
                {pending ? "Saving..." : "Save settings"}
              </Button>
            ) : null
          }
        />
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        <div className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
          <p className="text-sm font-medium">Company details</p>
          <div className="mt-3 grid gap-3">
            <label className="grid gap-1.5 text-sm font-medium">
              Company name
              <Input value={companyName} required disabled={!canEdit} onChange={(event) => setCompanyName(event.target.value)} />
            </label>
            <label className="grid gap-1.5 text-sm font-medium">
              VAT / Tax number
              <Input value={vatNumber} disabled={!canEdit} onChange={(event) => setVatNumber(event.target.value)} />
            </label>
            <label className="grid gap-1.5 text-sm font-medium">
              Address
              <Input value={address} disabled={!canEdit} onChange={(event) => setAddress(event.target.value)} />
            </label>
          </div>
        </div>
        <div className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium">Phone numbers</p>
            {canEdit ? (
              <Button type="button" size="xs" variant="outline" onClick={() => setPhones((current) => [...current, { label: "", number: "" }])}>
                Add phone
              </Button>
            ) : null}
          </div>
          <div className="mt-3 grid gap-2">
            {phones.map((phone, index) => (
              <div key={index} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                <Input placeholder="Label" value={phone.label} disabled={!canEdit} onChange={(event) => setPhones((current) => current.map((item, i) => (i === index ? { ...item, label: event.target.value } : item)))} />
                <Input placeholder="Number" value={phone.number} disabled={!canEdit} onChange={(event) => setPhones((current) => current.map((item, i) => (i === index ? { ...item, number: event.target.value } : item)))} />
                {canEdit ? (
                  <Button type="button" variant="ghost" onClick={() => setPhones((current) => current.filter((_, i) => i !== index))}>
                    ×
                  </Button>
                ) : null}
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
          <p className="text-sm font-medium">Additional info</p>
          <div className="mt-3 grid gap-3">
            <label className="grid gap-1.5 text-sm font-medium">
              Logo
              <Input type="file" accept="image/png,image/jpeg,image/webp,image/gif" disabled={!canEdit} onChange={(event) => setLogo(event.target.files?.[0] ?? null)} />
              <span className="text-xs font-normal text-muted-foreground">PNG, JPG, WEBP, or GIF. The uploaded size is used on the receipt.</span>
            </label>
            <label className="grid gap-1.5 text-sm font-medium">
              Footer message
              <Input value={footerMessage} disabled={!canEdit} onChange={(event) => setFooterMessage(event.target.value)} />
            </label>
            <label className="grid gap-1.5 text-sm font-medium">
              Email
              <Input type="email" value={receiptEmail} disabled={!canEdit} onChange={(event) => setReceiptEmail(event.target.value)} />
            </label>
          </div>
        </div>
      </form>
      <aside className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
        <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Live receipt preview</p>
        <div className="rounded-lg bg-white p-4 text-center text-zinc-900 shadow-sm">
          {logo ? (
            <img src={URL.createObjectURL(logo)} alt="" className="mx-auto mb-2 h-10 object-contain" />
          ) : logoUrl ? (
            <img src={resolveImageUrl(logoUrl)} alt="" className="mx-auto mb-2 h-10 object-contain" />
          ) : null}
          <p className="font-semibold">{companyName || "Company"}</p>
          {address ? <p className="text-xs">{address}</p> : null}
          {vatNumber ? <p className="text-xs">VAT {vatNumber}</p> : null}
          {phones.filter((phone) => phone.number).map((phone) => (
            <p key={phone.number} className="text-xs">
              {phone.label ? `${phone.label}: ` : ""}
              {phone.number}
            </p>
          ))}
          <p className="mt-4 text-xl font-bold">000000</p>
          <p className="mt-6 text-xs">{footerMessage || "Thank you"}</p>
          {receiptEmail ? <p className="text-xs">{receiptEmail}</p> : null}
        </div>
      </aside>
    </section>
  );
}
