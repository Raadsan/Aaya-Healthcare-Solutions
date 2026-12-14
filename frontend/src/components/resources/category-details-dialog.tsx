"use client";

import { useEffect, useState } from "react";
import {
  FolderTree,
  HardDrive,
  Link as LinkIcon,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";

import { apiErrorMessage } from "@/api/errors";
import { getData, sendJson } from "@/api/http";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { resolveImageUrl } from "@/lib/format";

type SubcategoryItem = {
  id: number;
  categoryId: number;
  name: string;
  slug: string;
  description?: string | null;
  imageUrl?: string | null;
  sortOrder?: number;
  isActive: boolean;
};

type CategoryItem = {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  imageUrl?: string | null;
  sortOrder?: number;
  isActive: boolean;
  subcategories?: SubcategoryItem[];
  [key: string]: unknown;
};

export function CategoryDetailsDialog({
  category,
  onClose,
  onEditCategory,
  onRefresh,
}: {
  category: CategoryItem;
  onClose: () => void;
  onEditCategory?: (category: CategoryItem) => void;
  onRefresh?: () => void;
}) {
  const [subcategories, setSubcategories] = useState<SubcategoryItem[]>(
    category.subcategories || [],
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Subcategory Create / Edit Modal State
  const [editingSub, setEditingSub] = useState<SubcategoryItem | "new" | null>(null);
  const [subName, setSubName] = useState("");
  const [subSlug, setSubSlug] = useState("");
  const [subOrder, setSubOrder] = useState("0");
  const [subActive, setSubActive] = useState("true");
  const [subImageUrl, setSubImageUrl] = useState("");
  const [subFile, setSubFile] = useState<File | null>(null);
  const [imageMode, setImageMode] = useState<"device" | "url">("device");
  const [subPending, setSubPending] = useState(false);
  const [subError, setSubError] = useState<string | null>(null);

  // Subcategory Delete State
  const [deletingSub, setDeletingSub] = useState<SubcategoryItem | null>(null);
  const [deletePending, setDeletePending] = useState(false);

  // Fetch latest subcategories for this category
  function loadSubcategories() {
    setLoading(true);
    getData<CategoryItem>(`/categories/${category.id}`)
      .then((fresh) => {
        if (fresh && fresh.subcategories) {
          setSubcategories(fresh.subcategories);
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
    loadSubcategories();
  }, [category.id]);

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
    setSubName("");
    setSubSlug("");
    setSubOrder(String(subcategories.length + 1));
    setSubActive("true");
    setSubImageUrl("");
    setSubFile(null);
    setImageMode("device");
    setSubError(null);
  }

  function openEditSub(sub: SubcategoryItem) {
    setEditingSub(sub);
    setSubName(sub.name);
    setSubSlug(sub.slug);
    setSubOrder(String(sub.sortOrder ?? 0));
    setSubActive(sub.isActive ? "true" : "false");
    setSubImageUrl(sub.imageUrl || "");
    setSubFile(null);
    setImageMode(sub.imageUrl ? "url" : "device");
    setSubError(null);
  }

  function handleNameChange(val: string) {
    setSubName(val);
    if (editingSub === "new") {
      const generatedSlug = val
        .toLowerCase()
        .trim()
        .replace(/[^\w\s-]/g, "")
        .replace(/[\s_-]+/g, "-")
        .replace(/^-+|-+$/g, "");
      setSubSlug(generatedSlug);
    }
  }

  // Toggle active status directly
  async function toggleSubActive(sub: SubcategoryItem) {
    const nextActive = !sub.isActive;
    // Optimistic UI update
    setSubcategories((current) =>
      current.map((item) => (item.id === sub.id ? { ...item, isActive: nextActive } : item)),
    );
    try {
      await sendJson("put", `/categories/${category.id}/subcategories/${sub.id}`, {
        isActive: nextActive,
      });
      onRefresh?.();
    } catch (caught) {
      // Revert if failed
      setSubcategories((current) =>
        current.map((item) => (item.id === sub.id ? { ...item, isActive: sub.isActive } : item)),
      );
      setError(apiErrorMessage(caught));
    }
  }

  // Save subcategory (create or edit)
  async function handleSaveSub(e: React.FormEvent) {
    e.preventDefault();
    setSubPending(true);
    setSubError(null);

    try {
      if (subFile) {
        const formData = new FormData();
        formData.append("name", subName.trim());
        formData.append("slug", subSlug.trim());
        formData.append("sortOrder", subOrder || "0");
        formData.append("isActive", subActive);
        formData.append("image", subFile);
        formData.append("imageUrl", "__uploaded_file__");

        if (editingSub === "new") {
          await sendJson("post", `/categories/${category.id}/subcategories`, formData);
        } else if (editingSub) {
          await sendJson("put", `/categories/${category.id}/subcategories/${editingSub.id}`, formData);
        }
      } else {
        const payload: Record<string, unknown> = {
          name: subName.trim(),
          slug: subSlug.trim(),
          sortOrder: Number(subOrder) || 0,
          isActive: subActive === "true",
        };
        if (subImageUrl.trim() && !subImageUrl.startsWith("blob:")) {
          payload.imageUrl = subImageUrl.trim();
        }

        if (editingSub === "new") {
          await sendJson("post", `/categories/${category.id}/subcategories`, payload);
        } else if (editingSub) {
          await sendJson("put", `/categories/${category.id}/subcategories/${editingSub.id}`, payload);
        }
      }

      setEditingSub(null);
      loadSubcategories();
      onRefresh?.();
    } catch (caught) {
      setSubError(apiErrorMessage(caught));
    } finally {
      setSubPending(false);
    }
  }

  // Delete subcategory
  async function confirmDeleteSub() {
    if (!deletingSub) return;
    setDeletePending(true);
    try {
      await sendJson("delete", `/categories/${category.id}/subcategories/${deletingSub.id}`);
      setSubcategories((current) => current.filter((item) => item.id !== deletingSub.id));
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
        aria-labelledby="category-view-dialog-title"
        className="relative max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-card p-6 text-card-foreground shadow-2xl ring-1 ring-foreground/10 animate-in fade-in zoom-in-95 duration-150"
        onMouseDown={(event) => event.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <FolderTree className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Category & Subcategories
                </span>
                <span className="rounded-md bg-muted px-1.5 py-0.5 text-xs text-muted-foreground font-mono">
                  #{category.id}
                </span>
              </div>
              <h2 id="category-view-dialog-title" className="text-xl font-bold tracking-tight">
                {category.name}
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

        {/* Category Details Summary Card */}
        <div className="mt-4 rounded-xl border bg-muted/20 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {category.imageUrl ? (
                <img
                  src={resolveImageUrl(category.imageUrl)}
                  alt={category.name}
                  className="h-12 w-12 rounded-lg object-cover ring-1 ring-border"
                />
              ) : (
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-muted text-muted-foreground text-xs font-semibold">
                  No img
                </div>
              )}
              <div>
                <p className="font-semibold text-foreground text-sm">{category.name}</p>
                <p className="text-xs text-muted-foreground font-mono">slug: {category.slug}</p>
                {category.description ? (
                  <p className="mt-1 text-xs text-muted-foreground line-clamp-1">{category.description}</p>
                ) : null}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Status:</span>
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  category.isActive
                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                {category.isActive ? "Active" : "Inactive"}
              </span>
              {onEditCategory ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-8 text-xs ml-2"
                  onClick={() => {
                    onClose();
                    onEditCategory(category);
                  }}
                >
                  <Pencil className="h-3 w-3 mr-1" />
                  Edit Category
                </Button>
              ) : null}
            </div>
          </div>
        </div>

        {/* Subcategories Section */}
        <div className="mt-6 space-y-3">
          <div className="flex items-center justify-between border-b pb-2.5">
            <div>
              <h3 className="text-base font-bold text-foreground">
                Subcategories ({subcategories.length})
              </h3>
              <p className="text-xs text-muted-foreground">
                Manage, add, update, delete, or toggle active status of subcategories in {category.name}.
              </p>
            </div>
            <Button type="button" size="sm" onClick={openCreateSub}>
              <Plus className="h-4 w-4 mr-1" />
              Add Subcategory
            </Button>
          </div>

          {/* Subcategories Table */}
          {loading && subcategories.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Loading subcategories...</p>
          ) : subcategories.length === 0 ? (
            <div className="rounded-xl border border-dashed p-8 text-center bg-muted/10">
              <p className="text-sm font-medium text-foreground">No subcategories yet</p>
              <p className="mt-1 text-xs text-muted-foreground">
                This category doesn't have any subcategories yet. Click "Add Subcategory" above to create the first one.
              </p>
              <Button type="button" size="sm" className="mt-3" onClick={openCreateSub}>
                <Plus className="h-3.5 w-3.5 mr-1" />
                Add Subcategory
              </Button>
            </div>
          ) : (
            <div className="overflow-hidden rounded-xl border bg-card shadow-2xs">
              <table className="w-full text-left text-sm">
                <thead className="border-b bg-muted/60 text-xs text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Image</th>
                    <th className="px-4 py-3 font-semibold">Subcategory</th>
                    <th className="px-4 py-3 font-semibold">Slug</th>
                    <th className="px-4 py-3 font-semibold text-center">Active Status</th>
                    <th className="px-4 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {subcategories.map((sub) => (
                    <tr key={sub.id} className="transition-colors hover:bg-muted/20">
                      <td className="px-4 py-3">
                        {sub.imageUrl ? (
                          <img
                            src={resolveImageUrl(sub.imageUrl)}
                            alt={sub.name}
                            className="h-9 w-9 rounded-md object-cover ring-1 ring-border"
                            onError={(e) => {
                              (e.currentTarget as HTMLImageElement).style.display = "none";
                            }}
                          />
                        ) : (
                          <span className="text-muted-foreground text-xs">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-semibold text-foreground">
                        {sub.name}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                        {sub.slug}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button
                          type="button"
                          onClick={() => toggleSubActive(sub)}
                          title="Click to toggle Active / Inactive"
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold transition-all hover:scale-105 active:scale-95 ${
                            sub.isActive
                              ? "bg-emerald-500/15 text-emerald-600 hover:bg-emerald-500/25 dark:text-emerald-400"
                              : "bg-muted text-muted-foreground hover:bg-muted/80"
                          }`}
                        >
                          <span
                            className={`h-2 w-2 rounded-full ${
                              sub.isActive ? "bg-emerald-500" : "bg-muted-foreground"
                            }`}
                          />
                          {sub.isActive ? "Active" : "Inactive"}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end gap-1">
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8"
                            title="Edit subcategory"
                            onClick={() => openEditSub(sub)}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 text-destructive hover:bg-destructive/10"
                            title="Delete subcategory"
                            onClick={() => setDeletingSub(sub)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Subcategory Create / Edit Dialog */}
        {editingSub ? (
          <div
            className="fixed inset-0 z-60 flex items-center justify-center bg-black/60 backdrop-blur-md p-4 animate-in fade-in duration-200"
            onMouseDown={() => setEditingSub(null)}
          >
            <form
              className="w-full max-w-md rounded-2xl bg-card p-5 text-card-foreground shadow-2xl ring-1 ring-foreground/15 space-y-3.5"
              onMouseDown={(e) => e.stopPropagation()}
              onSubmit={handleSaveSub}
            >
              <div className="flex items-center justify-between border-b pb-3">
                <h3 className="font-bold text-base">
                  {editingSub === "new" ? "Add Subcategory" : "Edit Subcategory"}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingSub(null)}
                  className="rounded-lg p-1 text-muted-foreground hover:bg-muted"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {subError ? <p className="text-xs text-destructive">{subError}</p> : null}

              <label className="grid gap-1.5 text-xs font-semibold">
                Subcategory Name *
                <Input
                  required
                  placeholder="e.g. Smart Phones"
                  value={subName}
                  onChange={(e) => handleNameChange(e.target.value)}
                />
              </label>

              <label className="grid gap-1.5 text-xs font-semibold">
                Slug *
                <Input
                  required
                  placeholder="e.g. smart-phones"
                  value={subSlug}
                  onChange={(e) => setSubSlug(e.target.value)}
                />
              </label>

              <div className="space-y-1.5 text-xs font-semibold">
                <span>Subcategory Image</span>
                <div className="rounded-xl border bg-muted/20 p-2.5 space-y-2">
                  <div className="flex items-center gap-1 rounded-lg bg-muted/60 p-1">
                    <button
                      type="button"
                      onClick={() => setImageMode("device")}
                      className={`flex-1 py-1 text-center rounded text-[11px] font-semibold transition-colors ${
                        imageMode === "device" ? "bg-background text-foreground shadow-2xs" : "text-muted-foreground"
                      }`}
                    >
                      <HardDrive className="inline h-3 w-3 mr-1" />
                      From Device
                    </button>
                    <button
                      type="button"
                      onClick={() => setImageMode("url")}
                      className={`flex-1 py-1 text-center rounded text-[11px] font-semibold transition-colors ${
                        imageMode === "url" ? "bg-background text-foreground shadow-2xs" : "text-muted-foreground"
                      }`}
                    >
                      <LinkIcon className="inline h-3 w-3 mr-1" />
                      Image URL
                    </button>
                  </div>

                  {imageMode === "device" ? (
                    <div>
                      <input
                        type="file"
                        accept="image/*"
                        className="text-xs"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            setSubFile(file);
                            setSubImageUrl(URL.createObjectURL(file));
                          }
                        }}
                      />
                      {subImageUrl && (
                        <div className="mt-2 flex items-center gap-2">
                          <img
                            src={subImageUrl}
                            alt="Preview"
                            className="h-10 w-10 rounded object-cover ring-1 ring-border"
                          />
                          <span className="text-[11px] text-muted-foreground truncate">
                            {subFile?.name || "Selected image"}
                          </span>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div>
                      <Input
                        type="url"
                        placeholder="https://example.com/image.png"
                        value={subImageUrl.startsWith("blob:") ? "" : subImageUrl}
                        onChange={(e) => {
                          setSubFile(null);
                          setSubImageUrl(e.target.value);
                        }}
                      />
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="grid gap-1.5 text-xs font-semibold">
                  Sort Order
                  <Input
                    type="number"
                    value={subOrder}
                    onChange={(e) => setSubOrder(e.target.value)}
                  />
                </label>

                <label className="grid gap-1.5 text-xs font-semibold">
                  Active Status
                  <select
                    className="h-9 w-full rounded-lg border border-input bg-background px-2 text-xs font-medium outline-none"
                    value={subActive}
                    onChange={(e) => setSubActive(e.target.value)}
                  >
                    <option value="true">Active (Yes)</option>
                    <option value="false">Inactive (No)</option>
                  </select>
                </label>
              </div>

              <div className="flex justify-end gap-2 border-t pt-3">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setEditingSub(null)}
                >
                  Cancel
                </Button>
                <Button type="submit" size="sm" disabled={subPending}>
                  {subPending ? "Saving..." : "Save Subcategory"}
                </Button>
              </div>
            </form>
          </div>
        ) : null}

        {/* Delete Confirmation Modal */}
        {deletingSub ? (
          <div
            className="fixed inset-0 z-60 flex items-center justify-center bg-black/60 backdrop-blur-md p-4 animate-in fade-in duration-200"
            onMouseDown={() => setDeletingSub(null)}
          >
            <div
              className="w-full max-w-sm rounded-2xl bg-card p-5 text-card-foreground shadow-2xl ring-1 ring-foreground/15 space-y-3"
              onMouseDown={(e) => e.stopPropagation()}
            >
              <h3 className="font-bold text-base text-destructive">Delete Subcategory</h3>
              <p className="text-xs text-muted-foreground">
                Are you sure you want to delete <strong className="text-foreground">{deletingSub.name}</strong>? This action cannot be undone.
              </p>
              <div className="flex justify-end gap-2 border-t pt-3">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setDeletingSub(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  disabled={deletePending}
                  onClick={confirmDeleteSub}
                >
                  {deletePending ? "Deleting..." : "Delete"}
                </Button>
              </div>
            </div>
          </div>
        ) : null}

        {/* Dialog Footer */}
        <div className="mt-6 flex items-center justify-end border-t pt-4">
          <Button type="button" variant="outline" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}

