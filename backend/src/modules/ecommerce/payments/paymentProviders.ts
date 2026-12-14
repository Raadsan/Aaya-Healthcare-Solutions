import type { PaymentProvider } from "../../../../generated/prisma/enums.ts";

/**
 * Mobile money operators shown in the app: Hormuud, Somtel, Somnet.
 */
export const PAYMENT_PROVIDERS = [
  {
    code: "EVC",
    name: "Hormuud",
    shortName: "Hormuud",
    currency: "USD",
    phonePrefixes: ["25261", "25277"],
    icon: "hormuud",
    isActive: true,
  },
  {
    code: "SOMTEL",
    name: "Somtel",
    shortName: "Somtel",
    currency: "USD",
    phonePrefixes: ["25262", "25263"],
    icon: "somtel",
    isActive: true,
  },
  {
    code: "SOMNET",
    name: "Somnet",
    shortName: "Somnet",
    currency: "USD",
    phonePrefixes: ["25268"],
    icon: "somnet",
    isActive: true,
  },
];

export function getActivePaymentProviders() {
  return PAYMENT_PROVIDERS.filter((p) => p.isActive);
}

export function toPaymentProvider(code?: string | null): PaymentProvider {
  const key = String(code || "").toUpperCase();
  if (key === "SOMTEL") return "SOMTEL";
  if (key === "SOMNET") return "SOMNET";
  if (key === "WAAFI") return "WAAFI";
  return "EVC";
}

export function paymentProviderFromMethod(method?: string | null): PaymentProvider {
  const key = String(method || "").toLowerCase();
  if (key === "somtel") return "SOMTEL";
  if (key === "somnet") return "SOMNET";
  if (key === "waafi") return "WAAFI";
  return "EVC";
}

export function isValidProvider(code) {
  return PAYMENT_PROVIDERS.some((p) => p.code === code && p.isActive);
}

export function detectProvider(phone) {
  const digits = String(phone || "").replace(/\D/g, "");
  const normalized = digits.startsWith("252") ? digits : `252${digits.replace(/^0+/, "")}`;
  const active = PAYMENT_PROVIDERS.filter((item) => item.isActive);
  const hormuud = active.find((item) => item.code === "EVC" && item.phonePrefixes.some((prefix) => normalized.startsWith(prefix)));
  if (hormuud) return hormuud;
  const somtel = active.find((item) => item.code === "SOMTEL" && item.phonePrefixes.some((prefix) => normalized.startsWith(prefix)));
  if (somtel) return somtel;
  const somnet = active.find((item) => item.code === "SOMNET" && item.phonePrefixes.some((prefix) => normalized.startsWith(prefix)));
  if (somnet) return somnet;
  return active.find((item) => item.phonePrefixes.some((prefix) => normalized.startsWith(prefix))) || null;
}
