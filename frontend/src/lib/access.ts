import type { AccessFlags, MenuAccess } from "@/api/types";

export const emptyAccess: AccessFlags = {
  canView: false,
  canCreate: false,
  canUpdate: false,
  canDelete: false,
};

export const fullAccess: AccessFlags = {
  canView: true,
  canCreate: true,
  canUpdate: true,
  canDelete: true,
};

function normalizePath(value: string | null | undefined) {
  if (!value) return "/";
  const trimmed = value.replace(/\/create$/, "").replace(/\/+$/, "");
  return trimmed || "/";
}

export function accessForPath(menus: MenuAccess[], pathname: string): AccessFlags {
  const path = normalizePath(pathname);
  if (path === "/profile" || path === "/dashboard" || path === "/auth" || path === "/config") {
    return fullAccess;
  }

  const best = { flags: emptyAccess, length: -1 };

  function consider(url: string | null | undefined, flags: AccessFlags, prefixOk: boolean) {
    const normalized = normalizePath(url);
    if (normalized === "/") return;
    const exact = path === normalized;
    const nested = prefixOk && path.startsWith(`${normalized}/`);
    if (!exact && !nested) return;
    if (normalized.length > best.length) {
      best.flags = flags;
      best.length = normalized.length;
    }
  }

  for (const menu of menus) {
    consider(menu.url, menu, menu.submenus.length === 0);
    for (const submenu of menu.submenus) {
      consider(submenu.url, submenu, true);
    }
  }

  return best.length >= 0 ? best.flags : emptyAccess;
}

export function panelHref(url: string | null) {
  if (!url) return "/dashboard";
  return url.replace(/\/create$/, "") || "/dashboard";
}
