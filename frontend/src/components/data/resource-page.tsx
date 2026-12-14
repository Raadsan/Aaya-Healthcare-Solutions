"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Plus } from "lucide-react";

import { apiErrorMessage } from "@/api/errors";
import type { PageMeta } from "@/api/types";
import { DataTable, PageHeading } from "@/components/data/data-table";
import { DeleteDialog } from "@/components/data/delete-dialog";
import { FormDialog } from "@/components/data/form-dialog";
import { ViewDialog } from "@/components/data/view-dialog";
import { asInput, castFields, type Column, type FormField } from "@/components/data/types";
import { Button } from "@/components/ui/button";
import { useAccess, useApp } from "@/components/shell/app-state";

export function ResourcePage<T extends { id: number }>({
  title,
  description,
  menuKey,
  submenuKey,
  columns,
  fields,
  load,
  create,
  update,
  remove,
  toValues,
  renderView,
  toolbar,
  reloadKey,
}: {
  title: string;
  description?: string;
  menuKey: string;
  submenuKey?: string;
  columns: Column<T>[];
  fields: FormField[];
  load: (query: { page: number; search: string }) => Promise<{ rows: T[]; meta: PageMeta | null }>;
  create?: (values: Record<string, unknown>) => Promise<void>;
  update?: (row: T, values: Record<string, unknown>) => Promise<void>;
  remove?: (row: T) => Promise<void>;
  toValues?: (row: T) => Record<string, string>;
  renderView?: (row: T, onClose: () => void, onEdit?: (row: T) => void, onRefresh?: () => void) => React.ReactNode;
  toolbar?: ReactNode;
  reloadKey?: string | number;
}) {
  const access = useAccess(menuKey, submenuKey);
  const { search } = useApp();
  const [page, setPage] = useState(1);
  const [appliedSearch, setAppliedSearch] = useState(search);
  const [rows, setRows] = useState<T[]>([]);
  const [meta, setMeta] = useState<PageMeta | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [version, setVersion] = useState(0);
  const [editing, setEditing] = useState<T | null | "new">(null);
  const [viewing, setViewing] = useState<T | null>(null);
  const [values, setValues] = useState<Record<string, string>>({});
  const [files, setFiles] = useState<Record<string, File | File[] | null>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [deleting, setDeleting] = useState<T | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const loadRef = useRef(load);
  loadRef.current = load;

  if (search !== appliedSearch) {
    setAppliedSearch(search);
    setPage(1);
  }

  const previousReloadKey = useRef(reloadKey);
  if (reloadKey !== previousReloadKey.current) {
    previousReloadKey.current = reloadKey;
    if (page !== 1) setPage(1);
  }

  useEffect(() => {
    let active = true;
    setLoading(true);
    loadRef.current({ page, search: appliedSearch })
      .then((result) => {
        if (!active) return;
        setRows(result.rows);
        setMeta(result.meta);
        setError(null);
      })
      .catch((caught) => {
        if (active) setError(apiErrorMessage(caught));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [appliedSearch, page, reloadKey, version]);

  if (!access.canView) {
    return <p className="text-sm text-muted-foreground">You do not have access to {title}.</p>;
  }

  const mode = editing === "new" ? "create" : "edit";
  const visibleFields = fields.filter((field) => mode === "create" || !field.createOnly);
  const canCreate = access.canCreate && Boolean(create);
  const canUpdate = access.canUpdate && Boolean(update);
  const canDelete = access.canDelete && Boolean(remove);

  function openCreate() {
    setEditing("new");
    const initialValues: Record<string, string> = {};
    for (const field of fields) {
      if (field.defaultValue !== undefined) {
        initialValues[field.name] = field.defaultValue;
      } else if (field.name === "isActive" || field.name === "isAvailable" || field.name === "active") {
        initialValues[field.name] = "true";
      } else if (field.name === "status") {
        const hasActive = field.options?.some((opt) => opt.value === "active");
        if (hasActive) {
          initialValues[field.name] = "active";
        }
      }
    }
    setValues(initialValues);
    setFiles({});
    setFormError(null);
  }

  function openEdit(row: T) {
    const next = toValues
      ? toValues(row)
      : Object.fromEntries(fields.map((field) => [field.name, asInput((row as Record<string, unknown>)[field.name])]));
    setValues(next);
    setFiles({});
    setEditing(row);
    setFormError(null);
  }

  function handleFieldChange(name: string, value: string, file?: File | null, galleryFiles?: File[]) {
    setValues((current) => {
      const next = { ...current, [name]: value };
      for (const field of fields) {
        if (field.optionsDependsOn === name) next[field.name] = "";
      }
      return next;
    });
    if (file !== undefined) {
      setFiles((current) => ({
        ...current,
        [name]: file,
        ...(galleryFiles ? { images: galleryFiles } : {}),
      }));
    }
  }

  async function save() {
    setPending(true);
    setFormError(null);
    try {
      const body = castFields(fields, values, mode);
      const hasFiles = Object.values(files).some((f) =>
        Array.isArray(f) ? f.some((item) => item instanceof File) : f instanceof File,
      );

      let payload: Record<string, unknown> = body;

      if (hasFiles) {
        const formData = new FormData();
        for (const [key, val] of Object.entries(body)) {
          if (val !== undefined && val !== null) {
            formData.append(key, String(val));
          }
        }
        for (const [key, fileOrFiles] of Object.entries(files)) {
          if (Array.isArray(fileOrFiles)) {
            for (const f of fileOrFiles) {
              if (f instanceof File) {
                formData.append(key, f);
              }
            }
          } else if (fileOrFiles instanceof File) {
            const fieldKey = key === "imageUrl" ? "image" : key;
            formData.append(fieldKey, fileOrFiles);
            if (key !== "image") {
              formData.set(key, "__uploaded_file__");
            }
          }
        }
        payload = formData as unknown as Record<string, unknown>;
      }

      if (editing === "new") await create?.(payload);
      else if (editing) await update?.(editing, payload);
      setEditing(null);
      setFiles({});
      setVersion((current) => current + 1);
    } catch (caught) {
      setFormError(apiErrorMessage(caught));
    } finally {
      setPending(false);
    }
  }

  async function confirmDelete() {
    if (!deleting) return;
    setPending(true);
    setDeleteError(null);
    try {
      await remove?.(deleting);
      setDeleting(null);
      setVersion((current) => current + 1);
    } catch (caught) {
      setDeleteError(apiErrorMessage(caught));
    } finally {
      setPending(false);
    }
  }

  return (
    <section>
      <PageHeading
        title={title}
        description={description}
        action={
          toolbar || canCreate ? (
            <div className="flex flex-wrap items-center gap-2">
              {toolbar}
              {canCreate ? (
                <Button type="button" onClick={openCreate}>
                  <Plus />
                  Create
                </Button>
              ) : null}
            </div>
          ) : null
        }
      />
      {error ? <p className="mb-3 text-sm text-destructive">{error}</p> : null}
      {loading && rows.length === 0 ? <p className="text-sm text-muted-foreground">Loading...</p> : null}
      <DataTable
        columns={columns}
        rows={rows}
        meta={meta}
        page={page}
        onPage={setPage}
        onView={(row) => setViewing(row)}
        onEdit={canUpdate ? openEdit : undefined}
        onDelete={canDelete ? setDeleting : undefined}
      />
      {viewing ? (
        renderView ? (
          renderView(
            viewing,
            () => setViewing(null),
            canUpdate ? openEdit : undefined,
            () => setVersion((c) => c + 1),
          )
        ) : (
          <ViewDialog
            title={title}
            row={viewing as T & Record<string, unknown>}
            fields={fields}
            onClose={() => setViewing(null)}
            onEdit={canUpdate ? (row) => { setViewing(null); openEdit(row); } : undefined}
          />
        )
      ) : null}
      {editing ? (
        <FormDialog
          title={editing === "new" ? `Create ${title}` : `Update ${title}`}
          fields={visibleFields}
          values={values}
          error={formError}
          pending={pending}
          onChange={handleFieldChange}
          onClose={() => setEditing(null)}
          onSubmit={save}
        />
      ) : null}
      {deleting ? (
        <DeleteDialog
          title={title}
          pending={pending}
          error={deleteError}
          onClose={() => setDeleting(null)}
          onConfirm={confirmDelete}
        />
      ) : null}
    </section>
  );
}
