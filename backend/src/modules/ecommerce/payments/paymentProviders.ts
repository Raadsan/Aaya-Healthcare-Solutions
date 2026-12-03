/**
 * Configurable list of supported mobile payment providers in Somalia.
 * Can easily add SOMTEL (eDahab), ZAAD, SAHAL etc.
 */
export const PAYMENT_PROVIDERS = [
  {
    code: "WAAFI",
    name: "WaafiPay (Hormuud / Telesom / Golis)",
    shortName: "Waafi",
    currency: "USD",
    phonePrefixes: ["25261", "25262", "25268", "25290"],
    icon: "waafi",
    isActive: true,
  },
  {
    code: "EVC",
    name: "EVC Plus (Hormuud)",
    shortName: "EVC Plus",
    currency: "USD",
    phonePrefixes: ["25261"],
    icon: "evc",
    isActive: true,
  },
  {
    code: "SOMTEL",
    name: "e-Dahab / Somtel",
    shortName: "Somtel",
    currency: "USD",
    phonePrefixes: ["25265", "25262"],
    icon: "somtel",
    isActive: true,
  },
];

export function getActivePaymentProviders() {
  return PAYMENT_PROVIDERS.filter((p) => p.isActive);
}

export function isValidProvider(code) {
  return PAYMENT_PROVIDERS.some((p) => p.code === code && p.isActive);
}
