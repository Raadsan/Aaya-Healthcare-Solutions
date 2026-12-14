"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

import { getList, sendJson } from "@/api/http";
import { ResourcePage } from "@/components/data/resource-page";
import { CategoryDetailsDialog } from "@/components/resources/category-details-dialog";
import { MenuDetailsDialog } from "@/components/resources/menu-details-dialog";
import { yesNo, type FormField } from "@/components/data/types";
import { useAccess, useApp } from "@/components/shell/app-state";
import { resolveImageUrl } from "@/lib/format";
import { getMenuIcon } from "@/lib/menu-icons";
import { MODULE_ORDER, moduleLabel, sortMenusByModule } from "@/lib/modules";

type Row = { id: number; [key: string]: unknown };

function text(row: Row, key: string) {
  const value = row[key];
  return value === null || value === undefined || value === "" ? "—" : String(value);
}

export function CategoriesScreen() {
  const categoryFields: FormField[] = [
    { name: "name", label: "Name", type: "text", required: true },
    { name: "slug", label: "Slug", type: "text", required: true },
    { name: "imageUrl", label: "Image", type: "image" },
    { name: "description", label: "Description", type: "textarea" },
    { name: "sortOrder", label: "Sort order", type: "number" },
    { name: "isActive", label: "Active", type: "select", valueType: "boolean", options: yesNo, defaultValue: "true" },
  ];
  return (
    <ResourcePage<Row>
      title="Categories"
      menuKey="categories"
      fields={categoryFields}
      columns={[
        {
          key: "image",
          header: "Image",
          render: (row) =>
            row.imageUrl ? (
              <img
                src={resolveImageUrl(String(row.imageUrl))}
                alt={String(row.name || "")}
                className="h-10 w-10 rounded object-cover ring-1 ring-border"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).style.display = "none";
                }}
              />
            ) : (
              "—"
            ),
        },
        { key: "name", header: "Name", render: (row) => text(row, "name") },
        { key: "slug", header: "Slug", render: (row) => text(row, "slug") },
        { key: "order", header: "Order", render: (row) => text(row, "sortOrder") },
        { key: "active", header: "Active", render: (row) => (row.isActive ? "Yes" : "No") },
      ]}
      load={(query) => getList("/categories", { search: query.search || undefined })}
      create={(values) => sendJson("post", "/categories", values).then(() => undefined)}
      update={(row, values) => sendJson("put", `/categories/${row.id}`, values).then(() => undefined)}
      remove={(row) => sendJson("delete", `/categories/${row.id}`).then(() => undefined)}
      renderView={(row, onClose, onEdit, refresh) => (
        <CategoryDetailsDialog
          category={row as any}
          onClose={onClose}
          onEditCategory={onEdit as any}
          onRefresh={refresh}
        />
      )}
    />
  );
}

export function MenusScreen() {
  const [moduleFilter, setModuleFilter] = useState("all");
  const [rows, setRows] = useState<Row[]>([]);
  const [movingId, setMovingId] = useState<number | null>(null);
  const [listVersion, setListVersion] = useState(0);
  const access = useAccess("config", "menus");
  const { refreshProfile } = useApp();
  const menuFields: FormField[] = [
    { name: "key", label: "Key", type: "text", required: true },
    { name: "title", label: "Title", type: "text", required: true },
    { name: "url", label: "URL", type: "text" },
    { name: "icon", label: "Icon / symbol", type: "icon", defaultValue: "layout-dashboard" },
    {
      name: "module",
      label: "Module",
      type: "select",
      options: MODULE_ORDER.map((key) => ({ label: moduleLabel(key), value: key })),
      defaultValue: moduleFilter !== "all" ? moduleFilter : "ecommerce",
    },
    { name: "description", label: "Description", type: "textarea" },
    { name: "isActive", label: "Active", type: "select", valueType: "boolean", options: yesNo, defaultValue: "true" },
  ];

  async function moveMenu(row: Row, direction: "up" | "down") {
    if (movingId) return;
    setMovingId(row.id);
    try {
      await sendJson("patch", `/menus/${row.id}/move`, { direction });
      setListVersion((current) => current + 1);
      await refreshProfile();
    } catch {
      setListVersion((current) => current + 1);
    } finally {
      setMovingId(null);
    }
  }

  return (
    <ResourcePage<Row>
      title="Menus"
      menuKey="config"
      submenuKey="menus"
      fields={menuFields}
      columns={[
        {
          key: "icon",
          header: "Icon",
          render: (row) => {
            const Icon = getMenuIcon(typeof row.icon === "string" ? row.icon : null);
            return <Icon className="h-4 w-4" />;
          },
        },
        { key: "title", header: "Title", render: (row) => text(row, "title") },
        { key: "key", header: "Key", render: (row) => text(row, "key") },
        { key: "module", header: "Module", render: (row) => moduleLabel(text(row, "module")) },
        { key: "url", header: "URL", render: (row) => text(row, "url") },
        {
          key: "order",
          header: "Order",
          render: (row) => {
            const moduleKey = String(row.module || "ecommerce");
            const siblings = rows.filter((item) => String(item.module || "ecommerce") === moduleKey);
            const index = siblings.findIndex((item) => item.id === row.id);
            const canMove = access.canUpdate;
            return (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={!canMove || index <= 0 || movingId === row.id}
                  onClick={() => moveMenu(row, "up")}
                  className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-30"
                  aria-label={`Move ${text(row, "title")} up`}
                  title="Move up"
                >
                  <ChevronUp className="h-4 w-4" />
                </button>
                <span className="min-w-6 text-center text-xs font-semibold tabular-nums">{index + 1}</span>
                <button
                  type="button"
                  disabled={!canMove || index < 0 || index >= siblings.length - 1 || movingId === row.id}
                  onClick={() => moveMenu(row, "down")}
                  className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-30"
                  aria-label={`Move ${text(row, "title")} down`}
                  title="Move down"
                >
                  <ChevronDown className="h-4 w-4" />
                </button>
              </div>
            );
          },
        },
        { key: "active", header: "Active", render: (row) => (row.isActive ? "Yes" : "No") },
      ]}
      load={async (query) => {
        const result = await getList<Row>("/menus", {
          search: query.search || undefined,
          ...(moduleFilter !== "all" ? { module: moduleFilter } : {}),
        });
        const sorted = sortMenusByModule(result.rows);
        setRows(sorted);
        return { ...result, rows: sorted };
      }}
      create={(values) => sendJson("post", "/menus", values).then(() => undefined)}
      update={(row, values) => sendJson("put", `/menus/${row.id}`, values).then(() => undefined)}
      remove={(row) => sendJson("delete", `/menus/${row.id}`).then(() => undefined)}
      reloadKey={`${moduleFilter}-${listVersion}`}
      toolbar={
        <label className="flex items-center gap-2 text-sm font-medium">
          <span className="text-muted-foreground">Module</span>
          <select
            className="h-9 min-w-40 rounded-lg border border-input bg-background px-2 text-sm font-medium outline-none"
            value={moduleFilter}
            onChange={(event) => setModuleFilter(event.target.value)}
          >
            <option value="all">All</option>
            {MODULE_ORDER.map((key) => (
              <option key={key} value={key}>
                {moduleLabel(key)}
              </option>
            ))}
          </select>
        </label>
      }
      renderView={(row, onClose, onEdit, refresh) => (
        <MenuDetailsDialog
          menu={row as any}
          onClose={onClose}
          onEditMenu={onEdit as any}
          onRefresh={refresh}
        />
      )}
    />
  );
}
