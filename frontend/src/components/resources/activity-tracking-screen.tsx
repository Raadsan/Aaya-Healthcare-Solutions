"use client";

import { useEffect, useState } from "react";

import { apiErrorMessage } from "@/api/errors";
import { getList } from "@/api/http";
import type { PageMeta } from "@/api/types";
import { DataTable, PageHeading } from "@/components/data/data-table";
import { useAccess, useApp } from "@/components/shell/app-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { when } from "@/lib/format";

type LogRow = {
  id: number;
  actorName: string;
  actorEmail?: string | null;
  action: string;
  description: string;
  module: string;
  createdAt: string;
};

export function ActivityTrackingScreen() {
  const access = useAccess("activity-tracking");
  const { search } = useApp();
  const [rows, setRows] = useState<LogRow[]>([]);
  const [meta, setMeta] = useState<PageMeta | null>(null);
  const [page, setPage] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [action, setAction] = useState("");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    if (!access.canView) return;
    let active = true;
    getList<LogRow>("/activity-logs", {
      page,
      limit: 25,
      search: search || undefined,
      from: from || undefined,
      to: to || undefined,
      action: action || undefined,
    })
      .then((result) => {
        if (!active) return;
        setRows(result.rows);
        setMeta(result.meta);
      })
      .catch((caught) => {
        if (active) setError(apiErrorMessage(caught));
      });
    return () => {
      active = false;
    };
  }, [access.canView, action, from, page, reload, search, to]);

  if (!access.canView) return <p className="text-sm text-muted-foreground">You do not have access to activity tracking.</p>;

  return (
    <section>
      <PageHeading
        title="Activity Tracking"
        description="See logins, orders, and other actions taken in the system."
        action={
          <Button type="button" variant="outline" onClick={() => setReload((value) => value + 1)}>
            Refresh log
          </Button>
        }
      />
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <label className="grid gap-1 text-xs font-medium">
          From
          <Input type="date" value={from} onChange={(event) => { setPage(1); setFrom(event.target.value); }} />
        </label>
        <label className="grid gap-1 text-xs font-medium">
          To
          <Input type="date" value={to} onChange={(event) => { setPage(1); setTo(event.target.value); }} />
        </label>
        <label className="grid gap-1 text-xs font-medium">
          Action
          <select className="h-9 rounded-lg border border-input bg-transparent px-2 text-sm" value={action} onChange={(event) => { setPage(1); setAction(event.target.value); }}>
            <option value="">All events</option>
            <option value="LOGIN">Login</option>
            <option value="CREATED">Created</option>
            <option value="UPDATED">Updated</option>
          </select>
        </label>
      </div>
      {error ? <p className="mb-3 text-sm text-destructive">{error}</p> : null}
      <DataTable
        rows={rows}
        meta={meta}
        page={page}
        onPage={setPage}
        columns={[
          { key: "no", header: "No", render: (row) => String(row.id) },
          {
            key: "actor",
            header: "Actor",
            render: (row) => (
              <div>
                <p className="font-medium uppercase">{row.actorName}</p>
                {row.actorEmail ? <p className="text-xs text-muted-foreground">{row.actorEmail}</p> : null}
              </div>
            ),
          },
          {
            key: "event",
            header: "Event",
            render: (row) => <span className="font-semibold uppercase text-sky-600">{row.action}</span>,
          },
          { key: "description", header: "Description", render: (row) => row.description },
          { key: "module", header: "Module", render: (row) => row.module.toUpperCase() },
          { key: "when", header: "Date/Time", render: (row) => when(row.createdAt) },
        ]}
      />
    </section>
  );
}
