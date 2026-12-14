export const MODULE_ORDER = ["ecommerce", "inventory", "auth", "accounting"] as const;

export const MODULE_LABELS: Record<string, string> = {
  auth: "Config",
  ecommerce: "Ecommerce",
  inventory: "Inventory",
  accounting: "Accounting",
};

export const MODULE_HOME: Record<string, string> = {
  auth: "/auth/users",
  ecommerce: "/ecommerce/dashboard",
  inventory: "/inventory",
  accounting: "/accounting",
};

export const MODULE_DASHBOARDS = new Set(["ecommerce", "inventory"]);

export const MODULE_ICONS: Record<string, string> = {
  auth: "settings",
  ecommerce: "shopping-bag",
  inventory: "warehouse",
  accounting: "calculator",
};

export function moduleLabel(key: string | null | undefined) {
  if (!key) return MODULE_LABELS.ecommerce;
  return MODULE_LABELS[key] ?? key;
}

export function moduleEntryHref(
  moduleKey: string,
  menus: Array<{ module?: string | null; url?: string | null; canView?: boolean }> = [],
) {
  if (MODULE_DASHBOARDS.has(moduleKey) && MODULE_HOME[moduleKey]) {
    return MODULE_HOME[moduleKey];
  }
  const first = menus.find(
    (menu) => (menu.module || "ecommerce") === moduleKey && menu.canView !== false && Boolean(menu.url),
  );
  return first?.url || MODULE_HOME[moduleKey] || "/dashboard";
}

export function sortMenusByModule<T extends { id?: number; module?: string | null; order?: number | null }>(
  menus: T[],
) {
  const rank = new Map(MODULE_ORDER.map((key, index) => [key, index]));
  return [...menus].sort((a, b) => {
    const leftModule = a.module || "ecommerce";
    const rightModule = b.module || "ecommerce";
    const moduleDiff = (rank.get(leftModule as (typeof MODULE_ORDER)[number]) ?? 99) - (rank.get(rightModule as (typeof MODULE_ORDER)[number]) ?? 99);
    if (moduleDiff !== 0) return moduleDiff;
    return (a.order ?? 0) - (b.order ?? 0) || (a.id ?? 0) - (b.id ?? 0);
  });
}

export function moduleFromPath(pathname: string) {
  if (pathname === "/dashboard" || pathname === "/profile") return null;
  if (pathname.startsWith("/auth") || pathname.startsWith("/config")) return "auth";
  if (pathname.startsWith("/inventory")) return "inventory";
  if (pathname.startsWith("/ecommerce")) return "ecommerce";
  if (pathname.startsWith("/accounting")) return "accounting";
  return null;
}
