import prisma from "../../../../db/prisma.ts";
import { removeStoredImage } from "../../../utils/image.ts";

const defaults = {
  id: 1,
  companyName: "Ecommerce",
  primaryColor: "#3c9a62",
  secondaryColor: "#f4f4f5",
};

function parsePhones(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function present(row) {
  return {
    companyName: row.companyName,
    logoUrl: row.logoUrl,
    primaryColor: row.primaryColor,
    secondaryColor: row.secondaryColor,
    vatNumber: row.vatNumber ?? "",
    address: row.address ?? "",
    phones: parsePhones(row.phones),
    footerMessage: row.footerMessage ?? "",
    receiptEmail: row.receiptEmail ?? "",
  };
}

export async function getSettings() {
  const existing = await prisma.setting.findUnique({ where: { id: 1 } });
  if (existing) return existing;
  return prisma.setting.create({ data: defaults });
}

export async function updateSettings(current, body) {
  const phones = body.phones !== undefined
    ? JSON.stringify(Array.isArray(body.phones) ? body.phones : parsePhones(body.phones))
    : undefined;

  const updated = await prisma.setting.update({
    where: { id: 1 },
    data: {
      ...(body.companyName !== undefined ? { companyName: body.companyName } : {}),
      ...(body.primaryColor !== undefined ? { primaryColor: body.primaryColor } : {}),
      ...(body.secondaryColor !== undefined ? { secondaryColor: body.secondaryColor } : {}),
      ...(body.logoUrl ? { logoUrl: body.logoUrl } : {}),
      ...(body.vatNumber !== undefined ? { vatNumber: body.vatNumber || null } : {}),
      ...(body.address !== undefined ? { address: body.address || null } : {}),
      ...(phones !== undefined ? { phones } : {}),
      ...(body.footerMessage !== undefined ? { footerMessage: body.footerMessage || null } : {}),
      ...(body.receiptEmail !== undefined ? { receiptEmail: body.receiptEmail || null } : {}),
    },
  });

  if (body.logoUrl && current.logoUrl && current.logoUrl !== updated.logoUrl) {
    await removeStoredImage(current.logoUrl);
  }

  return present(updated);
}
