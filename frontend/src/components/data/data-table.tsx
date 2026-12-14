import type { ReactNode } from "react";
import { ChevronLeft, ChevronRight, Eye, Pencil, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { PageMeta } from "@/api/types";
import type { Column } from "@/components/data/types";

export function DataTable<T extends { id: number }>({
  columns,
  rows,
  meta,
  page,
  onPage,
  onView,
  onEdit,
  onDelete,
  empty = "No records yet.",
}: {
  columns: Column<T>[];
  rows: T[];
  meta?: PageMeta | null;
  page?: number;
  onPage?: (page: number) => void;
  onView?: (row: T) => void;
  onEdit?: (row: T) => void;
  onDelete?: (row: T) => void;
  empty?: string;
}) {
  const showActions = Boolean(onView || onEdit || onDelete);

  return (
    <div className="overflow-hidden rounded-2xl border bg-card shadow-xs ring-1 ring-border/50">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="bg-primary text-primary-foreground text-xs font-bold uppercase tracking-wider">
            <tr>
              {columns.map((column) => (
                <th key={column.key} className="px-5 py-3.5 font-bold tracking-wide">
                  {column.header}
                </th>
              ))}
              {showActions ? <th className="px-5 py-3.5 text-right font-bold tracking-wide">ACTIONS</th> : null}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length + (showActions ? 1 : 0)} className="px-5 py-12 text-center text-muted-foreground">
                  {empty}
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.id} className="transition-colors hover:bg-muted/40">
                  {columns.map((column) => (
                    <td key={column.key} className={`px-5 py-3.5 align-middle ${column.className ?? ""}`}>
                      {column.render(row)}
                    </td>
                  ))}
                  {showActions ? (
                    <td className="px-5 py-3.5 align-middle">
                      <div className="flex justify-end gap-1.5">
                        {onView ? (
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 rounded-lg text-emerald-600 hover:bg-emerald-500/10 hover:text-emerald-700 dark:text-emerald-400"
                            aria-label="View"
                            title="View details"
                            onClick={() => onView(row)}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                        ) : null}
                        {onEdit ? (
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 rounded-lg text-blue-600 hover:bg-blue-500/10 hover:text-blue-700 dark:text-blue-400"
                            aria-label="Edit"
                            title="Edit"
                            onClick={() => onEdit(row)}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                        ) : null}
                        {onDelete ? (
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 rounded-lg text-rose-500 hover:bg-rose-500/10 hover:text-rose-600 dark:text-rose-400"
                            aria-label="Delete"
                            title="Delete"
                            onClick={() => onDelete(row)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        ) : null}
                      </div>
                    </td>
                  ) : null}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between border-t bg-muted/10 px-5 py-3 text-xs text-muted-foreground">
        <div>
          {meta ? (
            <span>
              {meta.total > 0
                ? `${(meta.page - 1) * meta.limit + 1}–${Math.min(meta.page * meta.limit, meta.total)} of ${meta.total}`
                : "0 records"}
            </span>
          ) : (
            <span>{rows.length} records</span>
          )}
        </div>
        {meta && meta.totalPages > 1 && onPage ? (
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 w-8 p-0"
              disabled={page === 1}
              onClick={() => onPage((page ?? 1) - 1)}
              aria-label="Previous page"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="px-2 text-xs font-semibold text-foreground">
              {page} of {meta.totalPages}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 w-8 p-0"
              disabled={page === meta.totalPages}
              onClick={() => onPage((page ?? 1) + 1)}
              aria-label="Next page"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function PageHeading({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold font-heading tracking-tight text-foreground">{title}</h1>
        {description ? <p className="mt-1 text-sm text-muted-foreground">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}
