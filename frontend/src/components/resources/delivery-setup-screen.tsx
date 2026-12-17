"use client";

import { FormEvent, useEffect, useState } from "react";

import { apiErrorMessage } from "@/api/errors";
import { getData, sendJson } from "@/api/http";
import { PageHeading } from "@/components/data/data-table";
import { useAccess } from "@/components/shell/app-state";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

type Zone = {
  id: number;
  name: string;
  kind: "district" | "region";
  price: number;
  isActive: boolean;
};

type Setup = {
  pickupEnabled: boolean;
  pickupPrice: number;
  pickupTitle: string;
  pickupMessage: string;
  homeEnabled: boolean;
  homePrice: number;
  homeTitle: string;
  homeMessage: string;
  outsideEnabled: boolean;
  outsideTitle: string;
  outsideMessage: string;
  zones: Zone[];
};

type CardKey = "pickup" | "home" | "outside";

export function DeliverySetupScreen() {
  const access = useAccess("deliveries", "deliveries-setup");
  const [setup, setSetup] = useState<Setup | null>(null);
  const [open, setOpen] = useState<CardKey | "all" | null>("all");
  const [pickupEnabled, setPickupEnabled] = useState(true);
  const [pickupPrice, setPickupPrice] = useState("0");
  const [pickupTitle, setPickupTitle] = useState("");
  const [pickupMessage, setPickupMessage] = useState("");
  const [homeEnabled, setHomeEnabled] = useState(true);
  const [homePrice, setHomePrice] = useState("0");
  const [homeTitle, setHomeTitle] = useState("");
  const [homeMessage, setHomeMessage] = useState("");
  const [outsideEnabled, setOutsideEnabled] = useState(true);
  const [outsideTitle, setOutsideTitle] = useState("");
  const [outsideMessage, setOutsideMessage] = useState("");
  const [draftName, setDraftName] = useState("");
  const [editingZone, setEditingZone] = useState<Zone | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function apply(data: Setup) {
    setSetup(data);
    setPickupEnabled(data.pickupEnabled);
    setPickupPrice(String(data.pickupPrice ?? 0));
    setPickupTitle(data.pickupTitle || "Store Pickup");
    setPickupMessage(data.pickupMessage || "");
    setHomeEnabled(data.homeEnabled);
    setHomePrice(String(data.homePrice ?? 0));
    setHomeTitle(data.homeTitle || "Home Delivery");
    setHomeMessage(data.homeMessage || "");
    setOutsideEnabled(data.outsideEnabled);
    setOutsideTitle(data.outsideTitle || "");
    setOutsideMessage(data.outsideMessage || "");
  }

  useEffect(() => {
    getData<Setup>("/deliveries/setup")
      .then(apply)
      .catch((caught) => setError(apiErrorMessage(caught)));
  }, []);

  async function saveCard(key: CardKey) {
    setPending(true);
    setError(null);
    try {
      const payload =
        key === "pickup"
          ? { pickupEnabled, pickupPrice: Number(pickupPrice || 0), pickupTitle, pickupMessage }
          : key === "home"
            ? { homeEnabled, homePrice: Number(homePrice || 0), homeTitle, homeMessage }
            : { outsideEnabled, outsideTitle, outsideMessage };
      apply(await sendJson<Setup>("put", "/deliveries/setup", payload));
      setOpen(null);
    } catch (caught) {
      setError(apiErrorMessage(caught));
    } finally {
      setPending(false);
    }
  }

  async function disableCard(key: CardKey) {
    setPending(true);
    setError(null);
    try {
      const payload =
        key === "pickup" ? { pickupEnabled: false } : key === "home" ? { homeEnabled: false } : { outsideEnabled: false };
      apply(await sendJson<Setup>("put", "/deliveries/setup", payload));
      setOpen(null);
    } catch (caught) {
      setError(apiErrorMessage(caught));
    } finally {
      setPending(false);
    }
  }

  async function addZone(event: FormEvent) {
    event.preventDefault();
    if (!draftName.trim()) return;
    setPending(true);
    setError(null);
    try {
      await sendJson("post", "/deliveries/zones", { name: draftName.trim(), kind: "district", isActive: true });
      setDraftName("");
      apply(await getData<Setup>("/deliveries/setup"));
    } catch (caught) {
      setError(apiErrorMessage(caught));
    } finally {
      setPending(false);
    }
  }

  async function saveZone(event: FormEvent) {
    event.preventDefault();
    if (!editingZone) return;
    setPending(true);
    setError(null);
    try {
      await sendJson("put", `/deliveries/zones/${editingZone.id}`, { name: editingZone.name, kind: "district" });
      setEditingZone(null);
      apply(await getData<Setup>("/deliveries/setup"));
    } catch (caught) {
      setError(apiErrorMessage(caught));
    } finally {
      setPending(false);
    }
  }

  async function removeZone(zone: Zone) {
    setError(null);
    try {
      await sendJson("delete", `/deliveries/zones/${zone.id}`);
      apply(await getData<Setup>("/deliveries/setup"));
    } catch (caught) {
      setError(apiErrorMessage(caught));
    }
  }

  if (!access.canView) return <p className="text-sm text-muted-foreground">You do not have access to delivery setup.</p>;

  const canEdit = access.canUpdate || access.canCreate;

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <PageHeading title="Delivery setup" description="Three delivery options. Open a card to edit its title and description." />
      {error ? <p className="text-sm text-destructive">{error}</p> : null}

      <Card>
        <CardHeader className="border-b">
          <CardTitle>{pickupTitle || "Store Pickup"}</CardTitle>
          <CardDescription>{pickupMessage || "Collect from the store."}</CardDescription>
          <CardAction className="flex gap-2">
            <Button type="button" variant="outline" size="sm" disabled={!canEdit} onClick={() => setOpen(open === "pickup" ? null : "pickup")}>
              Update
            </Button>
            <Button type="button" variant="destructive" size="sm" disabled={!canEdit || !pickupEnabled} onClick={() => disableCard("pickup")}>
              Delete
            </Button>
          </CardAction>
        </CardHeader>
        {open === "all" || open === "pickup" ? (
          <CardContent className="grid gap-3 pt-4">
            <p className="text-xs text-muted-foreground">{pickupEnabled ? "Shown at checkout" : "Hidden at checkout"}</p>
            <label className="grid gap-1 text-sm">
              Title
              <Input value={pickupTitle} disabled={!canEdit} onChange={(event) => setPickupTitle(event.target.value)} />
            </label>
            <label className="grid gap-1 text-sm">
              Description
              <Input value={pickupMessage} disabled={!canEdit} onChange={(event) => setPickupMessage(event.target.value)} />
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={pickupEnabled} disabled={!canEdit} onChange={(event) => setPickupEnabled(event.target.checked)} />
              Pickup is available
            </label>
            <label className="grid gap-1 text-sm">
              Pickup price
              <Input type="number" min="0" step="0.01" value={pickupPrice} disabled={!canEdit} onChange={(event) => setPickupPrice(event.target.value)} />
            </label>
            {canEdit ? (
              <Button type="button" disabled={pending} onClick={() => saveCard("pickup")}>
                {pending ? "Saving..." : "Save pickup"}
              </Button>
            ) : null}
          </CardContent>
        ) : null}
      </Card>

      <Card>
        <CardHeader className="border-b">
          <CardTitle>{homeTitle || "Home Delivery"}</CardTitle>
          <CardDescription>{homeMessage || "One price for every district."}</CardDescription>
          <CardAction className="flex gap-2">
            <Button type="button" variant="outline" size="sm" disabled={!canEdit} onClick={() => setOpen(open === "home" ? null : "home")}>
              Update
            </Button>
            <Button type="button" variant="destructive" size="sm" disabled={!canEdit || !homeEnabled} onClick={() => disableCard("home")}>
              Delete
            </Button>
          </CardAction>
        </CardHeader>
        {open === "all" || open === "home" ? (
          <CardContent className="grid gap-3 pt-4">
            <p className="text-xs text-muted-foreground">{homeEnabled ? "Shown at checkout" : "Hidden at checkout"}</p>
            <label className="grid gap-1 text-sm">
              Title
              <Input value={homeTitle} disabled={!canEdit} onChange={(event) => setHomeTitle(event.target.value)} />
            </label>
            <label className="grid gap-1 text-sm">
              Description
              <Input value={homeMessage} disabled={!canEdit} onChange={(event) => setHomeMessage(event.target.value)} />
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={homeEnabled} disabled={!canEdit} onChange={(event) => setHomeEnabled(event.target.checked)} />
              Home delivery is available
            </label>
            <label className="grid gap-1 text-sm">
              Home delivery price (one price for all districts)
              <Input type="number" min="0" step="0.01" value={homePrice} disabled={!canEdit} onChange={(event) => setHomePrice(event.target.value)} />
            </label>
            {canEdit ? (
              <Button type="button" disabled={pending} onClick={() => saveCard("home")}>
                {pending ? "Saving..." : "Save home delivery"}
              </Button>
            ) : null}

            <form onSubmit={addZone} className="grid gap-2 border-t pt-4">
              <h3 className="text-sm font-semibold">Districts</h3>
              <div className="flex gap-2">
                <Input placeholder="District name" value={draftName} disabled={!access.canCreate} onChange={(event) => setDraftName(event.target.value)} />
                <Button type="submit" disabled={pending || !access.canCreate}>
                  Add
                </Button>
              </div>
            </form>
            <div className="divide-y">
              {(setup?.zones || []).map((zone) => (
                <div key={zone.id} className="flex items-center gap-3 py-3 text-sm">
                  {editingZone?.id === zone.id ? (
                    <form onSubmit={saveZone} className="flex min-w-0 flex-1 gap-2">
                      <Input value={editingZone.name} onChange={(event) => setEditingZone({ ...editingZone, name: event.target.value })} />
                      <Button type="submit" size="sm" disabled={pending}>
                        Save
                      </Button>
                    </form>
                  ) : (
                    <p className="min-w-0 flex-1 font-medium">{zone.name}</p>
                  )}
                  <Button type="button" variant="outline" size="sm" disabled={!access.canUpdate} onClick={() => setEditingZone(zone)}>
                    Update
                  </Button>
                  <Button type="button" variant="ghost" size="sm" disabled={!access.canDelete} onClick={() => removeZone(zone)}>
                    Delete
                  </Button>
                </div>
              ))}
              {!setup?.zones.length ? <p className="py-4 text-sm text-muted-foreground">No districts yet.</p> : null}
            </div>
          </CardContent>
        ) : null}
      </Card>

      <Card>
        <CardHeader className="border-b">
          <CardTitle>{outsideTitle || "Outside home delivery"}</CardTitle>
          <CardDescription>{outsideMessage}</CardDescription>
          <CardAction className="flex gap-2">
            <Button type="button" variant="outline" size="sm" disabled={!canEdit} onClick={() => setOpen(open === "outside" ? null : "outside")}>
              Update
            </Button>
            <Button type="button" variant="destructive" size="sm" disabled={!canEdit || !outsideEnabled} onClick={() => disableCard("outside")}>
              Delete
            </Button>
          </CardAction>
        </CardHeader>
        {open === "all" || open === "outside" ? (
          <CardContent className="grid gap-3 pt-4">
            <p className="text-xs text-muted-foreground">{outsideEnabled ? "Shown at checkout. Customers cannot pay with this option." : "Hidden at checkout"}</p>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={outsideEnabled} disabled={!canEdit} onChange={(event) => setOutsideEnabled(event.target.checked)} />
              Show this option
            </label>
            <label className="grid gap-1 text-sm">
              Title
              <Input value={outsideTitle} disabled={!canEdit} onChange={(event) => setOutsideTitle(event.target.value)} />
            </label>
            <label className="grid gap-1 text-sm">
              Description
              <Input value={outsideMessage} disabled={!canEdit} onChange={(event) => setOutsideMessage(event.target.value)} />
            </label>
            {canEdit ? (
              <Button type="button" disabled={pending} onClick={() => saveCard("outside")}>
                {pending ? "Saving..." : "Save option"}
              </Button>
            ) : null}
          </CardContent>
        ) : null}
      </Card>
    </div>
  );
}
