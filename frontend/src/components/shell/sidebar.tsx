"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, ChevronDown, LogOut, User } from "lucide-react";

import { CompanyLogo } from "@/components/brand/branding";
import { Button } from "@/components/ui/button";
import { useApp } from "@/components/shell/app-state";
import { panelHref } from "@/lib/access";
import { resolveImageUrl } from "@/lib/format";
import { getMenuIcon } from "@/lib/menu-icons";
import { MODULE_ICONS, MODULE_ORDER, moduleEntryHref, moduleFromPath, moduleLabel } from "@/lib/modules";
import { clearSession } from "@/lib/session";

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { profile } = useApp();
  const menus = (profile?.menus ?? []).filter((menu) => menu.canView);
  const pathModule = moduleFromPath(pathname);
  const [openSubmenus, setOpenSubmenus] = useState<Record<number, boolean>>({});

  const activeModule = pathModule;
  const moduleMenus = useMemo(
    () =>
      menus
        .filter((menu) => (menu.module || "ecommerce") === activeModule)
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.id - b.id),
    [activeModule, menus],
  );

  const availableModules = useMemo(() => {
    const keys = Array.from(new Set(menus.map((menu) => menu.module || "ecommerce")));
    return [
      ...MODULE_ORDER.filter((key) => keys.includes(key)),
      ...keys.filter((key) => !MODULE_ORDER.includes(key as (typeof MODULE_ORDER)[number])),
    ];
  }, [menus]);

  function signOut() {
    clearSession();
    router.replace("/");
  }

  function openModule(moduleKey: string) {
    router.push(moduleEntryHref(moduleKey, menus));
  }

  return (
    <aside className="fixed inset-y-0 left-0 z-30 flex w-64 flex-col border-r bg-sidebar text-sidebar-foreground">
      <div className="flex h-16 items-center px-5">
        <CompanyLogo />
      </div>
      <nav className="flex-1 space-y-2 overflow-y-auto px-3 pb-4">
        {activeModule ? (
          <>
            <button
              type="button"
              onClick={() => router.push("/dashboard")}
              className="mb-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <ArrowLeft className="size-3.5" />
              Modules
            </button>
            <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              {moduleLabel(activeModule)}
            </p>
            {moduleMenus.map((menu) => {
              const Icon = getMenuIcon(menu.icon);
              const href = panelHref(menu.url);
              const children = menu.submenus.filter((item) => item.canView && item.url && !item.url.endsWith("/create"));
              const active = pathname === href || children.some((item) => panelHref(item.url) === pathname);
              const hasChildren = children.length > 0;
              const isOpen = openSubmenus[menu.id] !== undefined ? openSubmenus[menu.id] : active;

              return (
                <div key={menu.id}>
                  {hasChildren ? (
                    <div
                      className={`group flex items-center justify-between rounded-lg text-sm transition-colors ${
                        pathname === href
                          ? "bg-primary text-primary-foreground font-medium"
                          : active
                            ? "bg-muted/80 text-foreground font-medium"
                            : "hover:bg-muted text-sidebar-foreground"
                      }`}
                    >
                      <Link
                        href={href}
                        onClick={() => setOpenSubmenus((prev) => ({ ...prev, [menu.id]: true }))}
                        className="flex flex-1 items-center gap-2 px-3 py-2"
                      >
                        <Icon className="size-4 shrink-0" />
                        <span>{menu.title}</span>
                      </Link>
                      <button
                        type="button"
                        onClick={(event) => {
                          event.preventDefault();
                          event.stopPropagation();
                          setOpenSubmenus((prev) => ({ ...prev, [menu.id]: !isOpen }));
                        }}
                        className="rounded-r-lg p-2 text-muted-foreground hover:text-foreground"
                        aria-label={`Toggle ${menu.title} submenu`}
                      >
                        <ChevronDown className={`size-4 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                      </button>
                    </div>
                  ) : (
                    <Link
                      href={href}
                      className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors ${
                        pathname === href ? "bg-primary text-primary-foreground font-medium" : "hover:bg-muted"
                      }`}
                    >
                      <Icon className="size-4 shrink-0" />
                      <span>{menu.title}</span>
                    </Link>
                  )}
                  {hasChildren && isOpen ? (
                    <div className="mt-1 ml-4 space-y-1 border-l pl-3">
                      {children.map((item) => {
                        const childHref = panelHref(item.url);
                        return (
                          <Link
                            key={item.id}
                            href={childHref}
                            className={`block rounded-lg px-3 py-1.5 text-sm transition-colors ${
                              pathname === childHref
                                ? "bg-primary text-primary-foreground font-medium"
                                : "text-muted-foreground hover:bg-muted hover:text-foreground"
                            }`}
                          >
                            {item.title}
                          </Link>
                        );
                      })}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </>
        ) : (
          <>
            <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Modules</p>
            {availableModules.map((moduleKey) => {
              const Icon = getMenuIcon(MODULE_ICONS[moduleKey]);
              return (
                <button
                  key={moduleKey}
                  type="button"
                  onClick={() => openModule(moduleKey)}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-muted"
                >
                  <Icon className="size-4 shrink-0" />
                  <span>{moduleLabel(moduleKey)}</span>
                </button>
              );
            })}
          </>
        )}
        <div className="pt-2 border-t border-border/40">
          <Link
            href="/profile"
            className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm ${
              pathname === "/profile" ? "bg-primary text-primary-foreground font-medium" : "hover:bg-muted text-muted-foreground hover:text-foreground"
            }`}
          >
            <User className="size-4" />
            Profile
          </Link>
        </div>
      </nav>
      <div className="flex items-center gap-3 border-t p-3 bg-muted/20">
        <Link
          href="/profile"
          className="flex min-w-0 flex-1 items-center gap-3 rounded-lg p-1.5 transition-colors hover:bg-muted group"
          title="View Profile"
        >
          <div className="relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/10 text-primary font-semibold ring-2 ring-primary/20">
            {profile?.user.profileImage ? (
              <img
                src={resolveImageUrl(profile.user.profileImage)}
                alt={profile.user.fullName}
                className="h-full w-full object-cover"
              />
            ) : (
              <span>{profile?.user.fullName ? profile.user.fullName.charAt(0).toUpperCase() : "U"}</span>
            )}
            <span className="absolute bottom-0 right-0 size-2.5 rounded-full bg-emerald-500 ring-2 ring-sidebar" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold group-hover:text-primary transition-colors">
              {profile?.user.fullName || "User"}
            </p>
            <p className="truncate text-xs text-muted-foreground flex items-center gap-1">
              <span>{profile?.user.role?.name || "Staff"}</span>
              <span className="text-[10px] text-primary group-hover:underline">· View</span>
            </p>
          </div>
        </Link>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="shrink-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
          aria-label="Sign out"
          title="Sign out"
          onClick={signOut}
        >
          <LogOut className="size-4" />
        </Button>
      </div>
    </aside>
  );
}
