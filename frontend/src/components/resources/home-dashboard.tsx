"use client";

import { useRouter } from "next/navigation";

import { PageHeading } from "@/components/data/data-table";
import { useApp } from "@/components/shell/app-state";
import { getMenuIcon } from "@/lib/menu-icons";
import { MODULE_ICONS, MODULE_ORDER, moduleEntryHref, moduleLabel } from "@/lib/modules";

export function HomeDashboard() {
  const router = useRouter();
  const { profile } = useApp();
  const menus = (profile?.menus ?? []).filter((menu) => menu.canView);
  const modules = MODULE_ORDER.filter((key) =>
    menus.some((menu) => (menu.module || "ecommerce") === key),
  );

  return (
    <section>
      <PageHeading
        title="Dashboard"
        description="Choose a module to open its workspace."
      />
      {modules.length === 0 ? (
        <p className="text-sm text-muted-foreground">No modules are available for your role.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {modules.map((key) => {
            const Icon = getMenuIcon(MODULE_ICONS[key]);
            const count = menus.filter((menu) => (menu.module || "ecommerce") === key).length;
            return (
              <button
                key={key}
                type="button"
                onClick={() => router.push(moduleEntryHref(key, menus))}
                className="rounded-2xl border bg-card p-5 text-left shadow-xs ring-1 ring-border/50 transition-colors hover:border-primary/40 hover:bg-muted/40"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Icon className="h-5 w-5" />
                </span>
                <h2 className="mt-4 text-lg font-bold font-heading">{moduleLabel(key)}</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {count} {count === 1 ? "menu" : "menus"}
                </p>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
