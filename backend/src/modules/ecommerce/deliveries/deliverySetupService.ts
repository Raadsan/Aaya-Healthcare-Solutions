import prisma from "../../../../db/prisma.ts";
import { ApiError } from "../../../shared/ApiError.ts";
import { money } from "../products/productFlags.ts";

const defaults = {
  id: 1,
  pickupEnabled: true,
  pickupPrice: 0,
  pickupTitle: "Store Pickup",
  pickupMessage: "Collect from the store. No district needed.",
  homeEnabled: true,
  homePrice: 0,
  homeTitle: "Home Delivery",
  homeMessage: "Choose the district you want delivered to",
  outsideEnabled: true,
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
  const zones = (setting.zones || []).map(presentZone);
  const homePrice = money(setting.homePrice) || Math.max(0, ...zones.map((zone) => zone.price), 0);
  return {
    pickupEnabled: setting.pickupEnabled,
    pickupPrice: money(setting.pickupPrice),
    pickupFree: money(setting.pickupPrice) <= 0,
    pickupTitle: setting.pickupTitle || defaults.pickupTitle,
    pickupMessage: setting.pickupMessage || defaults.pickupMessage,
    homeEnabled: setting.homeEnabled !== false,
    homePrice,
    homeTitle: setting.homeTitle || defaults.homeTitle,
    homeMessage: setting.homeMessage || defaults.homeMessage,
    outsideEnabled: setting.outsideEnabled !== false,
    outsideTitle: setting.outsideTitle,
    outsideMessage: setting.outsideMessage,
    zones: zones.map((zone) => ({ ...zone, price: homePrice })),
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
  if (body.homePrice !== undefined) {
    await prisma.delivery_zone.updateMany({ where: { settingId: 1 }, data: { price: money(body.homePrice) } });
  }
  const updated = await prisma.delivery_setting.update({
    where: { id: 1 },
    data: {
      ...(body.pickupEnabled !== undefined ? { pickupEnabled: body.pickupEnabled } : {}),
      ...(body.pickupPrice !== undefined ? { pickupPrice: money(body.pickupPrice) } : {}),
      ...(body.pickupTitle !== undefined ? { pickupTitle: body.pickupTitle.trim() } : {}),
      ...(body.pickupMessage !== undefined ? { pickupMessage: body.pickupMessage.trim() } : {}),
      ...(body.homeEnabled !== undefined ? { homeEnabled: body.homeEnabled } : {}),
      ...(body.homePrice !== undefined ? { homePrice: money(body.homePrice) } : {}),
      ...(body.homeTitle !== undefined ? { homeTitle: body.homeTitle.trim() } : {}),
      ...(body.homeMessage !== undefined ? { homeMessage: body.homeMessage.trim() } : {}),
      ...(body.outsideEnabled !== undefined ? { outsideEnabled: body.outsideEnabled } : {}),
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
  const kind = body.kind || "district";
  const existing = await prisma.delivery_zone.findFirst({
    where: { settingId: 1, kind, name },
  });
  if (existing) throw new ApiError(400, "That place is already in the delivery list");
  const zone = await prisma.delivery_zone.create({
    data: {
      settingId: 1,
      name,
      kind,
      price: money(body.price ?? 0),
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
  const presented = present(setting);
  return {
    zones: presented.homeEnabled ? presented.zones.filter((zone) => zone.isActive) : [],
    home: {
      enabled: presented.homeEnabled && presented.zones.some((zone) => zone.isActive),
      price: presented.homePrice,
      title: presented.homeTitle,
      message: presented.homeMessage,
    },
    pickup: {
      enabled: presented.pickupEnabled,
      price: presented.pickupPrice,
      free: presented.pickupFree,
      label: presented.pickupTitle,
      title: presented.pickupTitle,
      message: presented.pickupMessage,
    },
    outside: {
      enabled: presented.outsideEnabled,
      title: presented.outsideTitle,
      message: presented.outsideMessage,
    },
  };
}
