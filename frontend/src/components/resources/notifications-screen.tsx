"use client";

import { useEffect, useState } from "react";

import { apiErrorMessage } from "@/api/errors";
import { getList, sendJson } from "@/api/http";
import { Button } from "@/components/ui/button";
import { PageHeading } from "@/components/data/data-table";
import { useAccess, useApp } from "@/components/shell/app-state";
import type { LiveNotice } from "@/components/shell/app-state";
import { when } from "@/lib/format";

export function NotificationsScreen() {
  const access = useAccess("notifications");
  const { markNoticeRead } = useApp();
  const [rows, setRows] = useState<LiveNotice[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getList<LiveNotice>("/notifications", { page: 1, limit: 30 })
      .then((result) => setRows(result.rows))
      .catch((caught) => setError(apiErrorMessage(caught)));
  }, []);

  useEffect(() => {
    function onNotice(event: Event) {
      const notice = (event as CustomEvent<LiveNotice>).detail;
      if (!notice) return;
      setRows((current) => [notice, ...current.filter((item) => item.id !== notice.id)]);
    }
    window.addEventListener("shop:notification", onNotice);
    return () => window.removeEventListener("shop:notification", onNotice);
  }, []);

  if (!access.canView) return <p className="text-sm text-muted-foreground">You do not have access to notifications.</p>;

  async function read(id: number) {
    await sendJson("put", `/notifications/${id}/read`);
    setRows((current) => current.map((item) => (item.id === id ? { ...item, isRead: true } : item)));
    markNoticeRead(id);
  }

  async function readAll() {
    await sendJson("put", "/notifications/read-all");
    setRows((current) => current.map((item) => ({ ...item, isRead: true })));
  }

  return (
    <section>
      <PageHeading
        title="Notifications"
        description="Order alerts arrive here immediately."
        action={
          <Button type="button" variant="outline" onClick={readAll}>
            Mark all read
          </Button>
        }
      />
      {error ? <p className="mb-3 text-sm text-destructive">{error}</p> : null}
      <div className="space-y-2">
        {rows.length === 0 ? <p className="text-sm text-muted-foreground">No notifications.</p> : null}
        {rows.map((notice) => (
          <article key={notice.id} className="flex items-start justify-between gap-4 rounded-xl bg-card p-4 ring-1 ring-foreground/10">
            <div>
              <p className="font-medium">{notice.title}</p>
              <p className="text-sm text-muted-foreground">{notice.message}</p>
              <p className="mt-1 text-xs text-muted-foreground">{when(notice.createdAt)}</p>
            </div>
            {notice.isRead ? (
              <span className="text-xs text-muted-foreground">Read</span>
            ) : (
              <Button type="button" size="sm" variant="outline" onClick={() => read(notice.id)}>
                Mark read
              </Button>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
