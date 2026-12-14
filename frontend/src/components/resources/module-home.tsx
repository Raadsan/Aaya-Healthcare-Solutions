"use client";

import Link from "next/link";

import { PageHeading } from "@/components/data/data-table";
import { useApp } from "@/components/shell/app-state";
import { panelHref } from "@/lib/access";
import { getMenuIcon } from "@/lib/menu-icons";
import { MODULE_HOME, moduleLabel } from "@/lib/modules";

export function ModuleHome({ moduleKey }: { moduleKey: string }) {
  const { profile } = useApp();
  const home = MODULE_HOME[moduleKey];
  const menus = (profile?.menus ?? [])
    .filter((menu) => menu.canView && (menu.module || "ecommerce") === moduleKey)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.id - b.id);

  return (
    <section>
      <PageHeading
        title={`${moduleLabel(moduleKey)} dashboard`}
        description={`Pages and tools in the ${moduleLabel(moduleKey)} module.`}
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {menus.map((menu) => {
          const Icon = getMenuIcon(menu.icon);
          const href = panelHref(menu.url || home);
          const children = menu.submenus.filter((item) => item.canView && item.url && !item.url.endsWith("/create"));
          return (
            <article
              key={menu.id}
              className="rounded-2xl border bg-card p-5 shadow-xs ring-1 ring-border/50"
            >
              <Link href={href} className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Icon className="h-5 w-5" />
                </span>
                <span>
                  <h2 className="font-bold font-heading">{menu.title}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {menu.description || `Open ${menu.title}`}
                  </p>
                </span>
              </Link>
              {children.length > 0 ? (
                <div className="mt-4 flex flex-wrap gap-2">
                  {children.map((item) => (
                    <Link
                      key={item.id}
                      href={panelHref(item.url)}
                      className="rounded-lg bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground hover:bg-muted/80 hover:text-foreground"
                    >
                      {item.title}
                    </Link>
                  ))}
                </div>
              ) : null}
            </article>
          );
        })}
      </div>
    </section>
  );
}
