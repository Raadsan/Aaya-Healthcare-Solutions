import prisma from "../../../../db/prisma.ts";
import { ApiError } from "../../../shared/ApiError.ts";
import { money } from "../products/productFlags.ts";

const defaults = {
  id: 1,
  pickupEnabled: true,
  pickupPrice: 0,
  outsideTitle: "Adminka ayaa idin la soo hadlayaa",
  outsideMessage: "Goobtan home delivery looma diyaariyo. Waan kula soo xiriiri doonaa.",
};

function norm(value) {
  return String(value || "").trim().toLowerCase();
}

function presentZone(zone) {
  return {
    id: zone.id,
    name: zone.name,
    kind: zone.kind,
    price: money(zone.price),
    isActive: zone.isActive,
  };
}

function present(setting) {
  return {
    pickupEnabled: setting.pickupEnabled,
    pickupPrice: money(setting.pickupPrice),
    pickupFree: money(setting.pickupPrice) <= 0,
    outsideTitle: setting.outsideTitle,
    outsideMessage: setting.outsideMessage,
    zones: (setting.zones || []).map(presentZone),
  };
}

export async function ensureSetting() {
  const existing = await prisma.delivery_setting.findUnique({
    where: { id: 1 },
    include: { zones: { orderBy: [{ kind: "asc" }, { name: "asc" }] } },
  });
  if (existing) return existing;
  return prisma.delivery_setting.create({
    data: defaults,
    include: { zones: true },
  });
}

export async function getSetup() {
  return present(await ensureSetting());
}

export async function updateSetup(body) {
  await ensureSetting();
  const updated = await prisma.delivery_setting.update({
    where: { id: 1 },
    data: {
      ...(body.pickupEnabled !== undefined ? { pickupEnabled: body.pickupEnabled } : {}),
      ...(body.pickupPrice !== undefined ? { pickupPrice: money(body.pickupPrice) } : {}),
      ...(body.outsideTitle !== undefined ? { outsideTitle: body.outsideTitle.trim() } : {}),
      ...(body.outsideMessage !== undefined ? { outsideMessage: body.outsideMessage.trim() } : {}),
    },
    include: { zones: { orderBy: [{ kind: "asc" }, { name: "asc" }] } },
  });
  return present(updated);
}

export async function createZone(body) {
  await ensureSetting();
  const name = body.name.trim();
  const kind = body.kind;
  const existing = await prisma.delivery_zone.findFirst({
    where: { settingId: 1, kind, name },
  });
  if (existing) throw new ApiError(400, "That place is already in the delivery list");
  const zone = await prisma.delivery_zone.create({
    data: {
      settingId: 1,
      name,
      kind,
      price: money(body.price),
      isActive: body.isActive !== false,
    },
  });
  return presentZone(zone);
}

export async function updateZone(id, body) {
  const current = await prisma.delivery_zone.findFirst({ where: { id, settingId: 1 } });
  if (!current) throw new ApiError(404, "Delivery place not found");
  const name = body.name !== undefined ? body.name.trim() : current.name;
  const kind = body.kind || current.kind;
  if (name !== current.name || kind !== current.kind) {
    const clash = await prisma.delivery_zone.findFirst({
      where: { settingId: 1, kind, name, NOT: { id } },
    });
    if (clash) throw new ApiError(400, "That place is already in the delivery list");
  }
  const zone = await prisma.delivery_zone.update({
    where: { id },
    data: {
      ...(body.name !== undefined ? { name } : {}),
      ...(body.kind !== undefined ? { kind } : {}),
      ...(body.price !== undefined ? { price: money(body.price) } : {}),
      ...(body.isActive !== undefined ? { isActive: body.isActive } : {}),
    },
  });
  return presentZone(zone);
}

export async function deleteZone(id) {
  const current = await prisma.delivery_zone.findFirst({ where: { id, settingId: 1 } });
  if (!current) throw new ApiError(404, "Delivery place not found");
  await prisma.delivery_zone.delete({ where: { id } });
}

export function matchZone(zones, district, city) {
  const active = zones.filter((zone) => zone.isActive);
  const districtName = norm(district);
  const cityName = norm(city);
  const byDistrict = active.find((zone) => zone.kind === "district" && norm(zone.name) === districtName);
  if (byDistrict) return byDistrict;
  return active.find((zone) => zone.kind === "region" && (norm(zone.name) === cityName || norm(zone.name) === districtName)) || null;
}

export async function activeZone(id) {
  if (!id) return null;
  return prisma.delivery_zone.findFirst({ where: { id, settingId: 1, isActive: true } });
}

export async function quoteDelivery() {
  const setting = await ensureSetting();
  const zones = setting.zones.filter((zone) => zone.isActive).map(presentZone);
  return {
    zones,
    pickup: {
      enabled: setting.pickupEnabled,
      price: money(setting.pickupPrice),
      free: money(setting.pickupPrice) <= 0,
      label: "Store Pickup",
    },
    outside: {
      title: setting.outsideTitle,
      message: setting.outsideMessage,
    },
  };
}
