"use client";

import { useEffect, useState } from "react";
import { ChevronDown, ChevronUp, Compass, Pencil, Plus, Trash2, X } from "lucide-react";

import { apiErrorMessage } from "@/api/errors";
import { getData, sendJson } from "@/api/http";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export type SubmenuItem = {
  id: number;
  menuId: number;
  key: string;
  title: string;
  url: string;
  description?: string | null;
  order?: number;
  isActive: boolean;
};

export type MenuItem = {
  id: number;
  key: string;
  title: string;
  url?: string | null;
  icon?: string | null;
  description?: string | null;
  order?: number;
  isActive: boolean;
  submenu?: SubmenuItem[];
  [key: string]: unknown;
};

export function MenuDetailsDialog({
  menu,
  onClose,
  onEditMenu,
  onRefresh,
}: {
  menu: MenuItem;
  onClose: () => void;
  onEditMenu?: (menu: MenuItem) => void;
  onRefresh?: () => void;
}) {
  const [submenus, setSubmenus] = useState<SubmenuItem[]>(menu.submenu || []);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Submenu Create / Edit Modal State
  const [editingSub, setEditingSub] = useState<SubmenuItem | "new" | null>(null);
  const [subTitle, setSubTitle] = useState("");
  const [subKey, setSubKey] = useState("");
  const [subUrl, setSubUrl] = useState("");
  const [subDesc, setSubDesc] = useState("");
  const [subActive, setSubActive] = useState("true");
  const [movingSubId, setMovingSubId] = useState<number | null>(null);
  const [subPending, setSubPending] = useState(false);
  const [subError, setSubError] = useState<string | null>(null);

  // Submenu Delete State
  const [deletingSub, setDeletingSub] = useState<SubmenuItem | null>(null);
  const [deletePending, setDeletePending] = useState(false);

  // Fetch latest submenus for this menu
  function loadSubmenus() {
    setLoading(true);
    getData<MenuItem>(`/menus/${menu.id}`)
      .then((fresh) => {
        if (fresh && fresh.submenu) {
          setSubmenus(
            [...fresh.submenu].sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.id - b.id),
          );
        }
      })
      .catch((caught) => {
        setError(apiErrorMessage(caught));
      })
      .finally(() => {
        setLoading(false);
      });
  }

  useEffect(() => {
    loadSubmenus();
  }, [menu.id]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        if (editingSub) setEditingSub(null);
        else if (deletingSub) setDeletingSub(null);
        else onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [editingSub, deletingSub, onClose]);

  function openCreateSub() {
    setEditingSub("new");
    setSubTitle("");
    setSubKey("");
    setSubUrl(menu.url ? `${menu.url}/` : "/");
    setSubDesc("");
    setSubActive("true");
    setSubError(null);
  }

  function openEditSub(sub: SubmenuItem) {
    setEditingSub(sub);
    setSubTitle(sub.title);
    setSubKey(sub.key);
    setSubUrl(sub.url);
    setSubDesc(sub.description || "");
    setSubActive(sub.isActive ? "true" : "false");
    setSubError(null);
  }

  function handleTitleChange(val: string) {
    setSubTitle(val);
    if (editingSub === "new") {
      const slugKey = val
        .toLowerCase()
        .trim()
        .replace(/[^\w\s-]/g, "")
        .replace(/[\s_-]+/g, "-")
        .replace(/^-+|-+$/g, "");
      setSubKey(slugKey);
      if (menu.url) {
        setSubUrl(`${menu.url.replace(/\/$/, "")}/${slugKey}`);
      }
    }
  }

  // Toggle active status directly
  async function toggleSubActive(sub: SubmenuItem) {
    const nextActive = !sub.isActive;
    // Optimistic UI update
    setSubmenus((current) =>
      current.map((item) => (item.id === sub.id ? { ...item, isActive: nextActive } : item)),
    );
    try {
      await sendJson("put", `/menus/${menu.id}/submenus/${sub.id}`, {
        isActive: nextActive,
      });
      onRefresh?.();
    } catch (caught) {
      // Revert on error
      setSubmenus((current) =>
        current.map((item) => (item.id === sub.id ? { ...item, isActive: sub.isActive } : item)),
      );
      setError(apiErrorMessage(caught));
    }
  }

  // Save submenu (create or edit)
  async function handleSaveSub(e: React.FormEvent) {
    e.preventDefault();
    if (!subTitle.trim()) {
      setSubError("Submenu title is required.");
      return;
    }
    if (!subKey.trim()) {
      setSubError("Submenu key is required.");
      return;
    }
    if (!subUrl.trim()) {
      setSubError("Submenu URL is required.");
      return;
    }

    setSubPending(true);
    setSubError(null);

    const payload = {
      title: subTitle.trim(),
      key: subKey.trim(),
      url: subUrl.trim(),
      description: subDesc.trim() || undefined,
      isActive: subActive === "true",
    };

    try {
      if (editingSub === "new") {
        await sendJson("post", `/menus/${menu.id}/submenus`, payload);
      } else if (editingSub) {
        await sendJson("put", `/menus/${menu.id}/submenus/${editingSub.id}`, payload);
      }
      setEditingSub(null);
      loadSubmenus();
      onRefresh?.();
    } catch (caught) {
      setSubError(apiErrorMessage(caught));
    } finally {
      setSubPending(false);
    }
  }

  async function moveSubmenu(sub: SubmenuItem, direction: "up" | "down") {
    if (movingSubId) return;
    setMovingSubId(sub.id);
    try {
      await sendJson("patch", `/menus/${menu.id}/submenus/${sub.id}/move`, { direction });
      loadSubmenus();
      onRefresh?.();
    } catch (caught) {
      setError(apiErrorMessage(caught));
    } finally {
      setMovingSubId(null);
    }
  }

  // Delete submenu
  async function handleDeleteSub() {
    if (!deletingSub) return;
    setDeletePending(true);
    try {
      await sendJson("delete", `/menus/${menu.id}/submenus/${deletingSub.id}`);
      setSubmenus((current) => current.filter((item) => item.id !== deletingSub.id));
      setDeletingSub(null);
      onRefresh?.();
    } catch (caught) {
      setError(apiErrorMessage(caught));
    } finally {
      setDeletePending(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md p-4 animate-in fade-in duration-200"
      role="presentation"
      onMouseDown={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="menu-view-dialog-title"
        className="relative max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-card p-6 text-card-foreground shadow-2xl ring-1 ring-foreground/10 animate-in fade-in zoom-in-95 duration-150"
        onMouseDown={(event) => event.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Compass className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Menu & Submenus
                </span>
                <span className="rounded-md bg-muted px-1.5 py-0.5 text-xs text-muted-foreground font-mono">
                  #{menu.id}
                </span>
              </div>
              <h2 id="menu-view-dialog-title" className="text-xl font-bold font-heading tracking-tight text-foreground">
                {menu.title}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error ? <p className="mt-3 text-sm text-destructive">{error}</p> : null}

        {/* Menu Details Summary Card */}
        <div className="mt-4 rounded-xl border bg-muted/20 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <p className="font-bold text-foreground text-base">{menu.title}</p>
                <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-mono text-muted-foreground">
                  key: {menu.key}
                </span>
              </div>
              <p className="text-xs text-muted-foreground font-mono">
                URL: {menu.url || "—"} {menu.icon ? `• Icon: ${menu.icon}` : ""}
              </p>
              {menu.description ? (
                <p className="text-xs text-muted-foreground">{menu.description}</p>
              ) : null}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Status:</span>
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  menu.isActive
                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                {menu.isActive ? "Active" : "Inactive"}
              </span>
              {onEditMenu ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-8 text-xs ml-2"
                  onClick={() => {
                    onClose();
                    onEditMenu(menu);
                  }}
                >
                  <Pencil className="h-3 w-3 mr-1" />
                  Edit Menu
                </Button>
              ) : null}
            </div>
          </div>
        </div>

        {/* Submenus Section */}
        <div className="mt-6 space-y-3">
          <div className="flex items-center justify-between border-b pb-2.5">
            <div>
              <h3 className="text-base font-bold font-heading text-foreground">
                Submenus ({submenus.length})
              </h3>
              <p className="text-xs text-muted-foreground">
                Manage, add, update, delete, or toggle active status of submenus in {menu.title}.
              </p>
            </div>
            <Button type="button" size="sm" onClick={openCreateSub}>
              <Plus className="h-4 w-4 mr-1" />
              Add Submenu
            </Button>
          </div>

          {/* Submenus Table */}
          {loading && submenus.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Loading submenus...</p>
          ) : submenus.length === 0 ? (
            <div className="rounded-xl border border-dashed p-8 text-center bg-muted/10">
              <p className="text-sm font-medium text-foreground">No submenus yet</p>
              <p className="mt-1 text-xs text-muted-foreground">
                This menu doesn't have any submenus yet. Click &quot;Add Submenu&quot; above to create the first one.
              </p>
              <Button type="button" size="sm" className="mt-3" onClick={openCreateSub}>
                <Plus className="h-3.5 w-3.5 mr-1" />
                Add Submenu
              </Button>
            </div>
          ) : (
            <div className="overflow-hidden rounded-xl border bg-card shadow-2xs">
              <table className="w-full text-left text-sm">
                <thead className="border-b bg-muted/60 text-xs text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Submenu Title</th>
                    <th className="px-4 py-3 font-semibold">Key</th>
                    <th className="px-4 py-3 font-semibold">URL</th>
                    <th className="px-4 py-3 font-semibold">Order</th>
                    <th className="px-4 py-3 font-semibold text-center">Status</th>
                    <th className="px-4 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {submenus.map((sub, index) => (
                    <tr key={sub.id} className="transition-colors hover:bg-muted/20">
                      <td className="px-4 py-3 font-semibold text-foreground">
                        {sub.title}
                        {sub.description ? (
                          <p className="text-xs font-normal text-muted-foreground line-clamp-1">{sub.description}</p>
                        ) : null}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                        {sub.key}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-primary">
                        {sub.url}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={index <= 0 || movingSubId === sub.id}
                            onClick={() => moveSubmenu(sub, "up")}
                            className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-30"
                            title="Move up"
                            aria-label={`Move ${sub.title} up`}
                          >
                            <ChevronUp className="h-4 w-4" />
                          </button>
                          <span className="min-w-6 text-center text-xs font-semibold tabular-nums">{index + 1}</span>
                          <button
                            type="button"
                            disabled={index >= submenus.length - 1 || movingSubId === sub.id}
                            onClick={() => moveSubmenu(sub, "down")}
                            className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-30"
                            title="Move down"
                            aria-label={`Move ${sub.title} down`}
                          >
                            <ChevronDown className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button
                          type="button"
                          onClick={() => toggleSubActive(sub)}
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold transition-all hover:scale-105 ${
                            sub.isActive
                              ? "bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 dark:text-emerald-400"
                              : "bg-muted text-muted-foreground hover:bg-muted/80"
                          }`}
                          title="Click to toggle Active status"
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              sub.isActive ? "bg-emerald-500" : "bg-muted-foreground"
                            }`}
                          />
                          {sub.isActive ? "Active" : "Inactive"}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditSub(sub)}
                            className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                            title="Edit submenu"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingSub(sub)}
                            className="rounded-md p-1.5 text-rose-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/30"
                            title="Delete submenu"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="mt-6 flex justify-end border-t pt-4">
          <Button type="button" variant="outline" onClick={onClose}>
            Close
          </Button>
        </div>

        {/* Submenu Create / Edit Dialog */}
        {editingSub ? (
          <div
            className="fixed inset-0 z-60 flex items-center justify-center bg-black/60 backdrop-blur-md p-4 animate-in fade-in duration-150"
            role="presentation"
            onMouseDown={() => setEditingSub(null)}
          >
            <div
              role="dialog"
              aria-modal="true"
              className="w-full max-w-md rounded-2xl bg-card p-6 shadow-2xl ring-1 ring-foreground/10 animate-in zoom-in-95 duration-150"
              onMouseDown={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b pb-3">
                <h3 className="font-bold font-heading text-lg text-foreground">
                  {editingSub === "new" ? "Add Submenu" : "Edit Submenu"}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingSub(null)}
                  className="rounded-lg p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {subError ? <p className="mt-3 text-xs text-destructive">{subError}</p> : null}

              <form onSubmit={handleSaveSub} className="mt-4 space-y-3.5">
                <div>
                  <label className="text-xs font-semibold text-foreground">
                    Submenu Title *
                  </label>
                  <Input
                    className="mt-1"
                    placeholder="e.g. Products List"
                    value={subTitle}
                    onChange={(e) => handleTitleChange(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-foreground">
                    Submenu Key *
                  </label>
                  <Input
                    className="mt-1 font-mono text-xs"
                    placeholder="e.g. products-list"
                    value={subKey}
                    onChange={(e) => setSubKey(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-foreground">
                    Submenu URL *
                  </label>
                  <Input
                    className="mt-1 font-mono text-xs"
                    placeholder="e.g. /products"
                    value={subUrl}
                    onChange={(e) => setSubUrl(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-foreground">
                    Description
                  </label>
                  <Input
                    className="mt-1"
                    placeholder="Optional description..."
                    value={subDesc}
                    onChange={(e) => setSubDesc(e.target.value)}
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-foreground">
                    Status
                  </label>
                  <select
                    className="mt-1 flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                    value={subActive}
                    onChange={(e) => setSubActive(e.target.value)}
                  >
                    <option value="true">Active</option>
                    <option value="false">Inactive</option>
                  </select>
                </div>

                <div className="mt-5 flex justify-end gap-2 border-t pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setEditingSub(null)}
                    disabled={subPending}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={subPending}>
                    {subPending ? "Saving..." : "Save Submenu"}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        ) : null}

        {/* Submenu Delete Confirm Dialog */}
        {deletingSub ? (
          <div
            className="fixed inset-0 z-60 flex items-center justify-center bg-black/60 backdrop-blur-md p-4 animate-in fade-in duration-150"
            role="presentation"
            onMouseDown={() => setDeletingSub(null)}
          >
            <div
              role="dialog"
              aria-modal="true"
              className="w-full max-w-sm rounded-2xl bg-card p-6 shadow-2xl ring-1 ring-foreground/10 animate-in zoom-in-95 duration-150"
              onMouseDown={(e) => e.stopPropagation()}
            >
              <h3 className="font-bold text-base text-destructive">Delete Submenu</h3>
              <p className="mt-2 text-xs text-muted-foreground">
                Are you sure you want to delete submenu{" "}
                <span className="font-semibold text-foreground">&quot;{deletingSub.title}&quot;</span>?
                This action cannot be undone.
              </p>
              <div className="mt-5 flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setDeletingSub(null)}
                  disabled={deletePending}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={handleDeleteSub}
                  disabled={deletePending}
                >
                  {deletePending ? "Deleting..." : "Delete"}
                </Button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
