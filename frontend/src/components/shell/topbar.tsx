"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Moon, Search, Sun } from "lucide-react";
import { useState } from "react";

import { sendJson } from "@/api/http";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useApp } from "@/components/shell/app-state";
import { panelHref } from "@/lib/access";

export function Topbar() {
  const pathname = usePathname();
  const { profile, search, setSearch, theme, toggleTheme, notices, unread, markNoticeRead } = useApp();
  const [open, setOpen] = useState(false);
  const title =
    pathname === "/profile"
      ? "Profile"
      : profile?.menus.flatMap((menu) => [menu, ...menu.submenus]).find((item) => item.url && panelHref(item.url) === pathname)?.title ??
        "Dashboard";

  async function openNotice(id: number) {
    await sendJson("put", `/notifications/${id}/read`).catch(() => undefined);
    markNoticeRead(id);
    setOpen(false);
  }

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b bg-background/90 px-6 backdrop-blur">
      <h1 className="w-40 shrink-0 text-lg font-semibold">{title}</h1>
      <form className="relative mx-auto hidden w-full max-w-md md:block" onSubmit={(event) => event.preventDefault()}>
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search data, users, or reports"
          className="h-9 rounded-full pl-9"
          aria-label="Search"
        />
      </form>
      <Button type="button" size="icon" variant="ghost" aria-label="Toggle theme" onClick={toggleTheme}>
        {theme === "dark" ? <Sun /> : <Moon />}
      </Button>
      <div className="relative">
        <Button type="button" size="icon" variant="ghost" aria-label="Notifications" onClick={() => setOpen((current) => !current)}>
          <Bell />
          {unread > 0 ? (
            <span className="absolute top-1 right-1 flex size-4 items-center justify-center rounded-full bg-destructive text-[10px] text-white">
              {unread > 9 ? "9+" : unread}
            </span>
          ) : null}
        </Button>
        {open ? (
          <div className="absolute right-0 mt-2 w-80 rounded-xl bg-popover p-2 text-popover-foreground shadow-lg ring-1 ring-foreground/10">
            {notices.length === 0 ? <p className="px-2 py-4 text-sm text-muted-foreground">No notifications</p> : null}
            {notices.map((notice) => (
              <button
                key={notice.id}
                type="button"
                className="block w-full rounded-lg px-2 py-2 text-left hover:bg-muted"
                onClick={() => openNotice(notice.id)}
              >
                <span className="block text-sm font-medium">{notice.title}</span>
                <span className="block text-xs text-muted-foreground">{notice.message}</span>
              </button>
            ))}
            <Link href="/notifications" className="mt-1 block rounded-lg px-2 py-2 text-center text-sm text-primary" onClick={() => setOpen(false)}>
              View all
            </Link>
          </div>
        ) : null}
      </div>
    </header>
  );
}
