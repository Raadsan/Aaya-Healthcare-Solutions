"use client";

import { Button } from "@/components/ui/button";

export function DeleteDialog({
  title,
  pending,
  error,
  onClose,
  onConfirm,
}: {
  title: string;
  pending: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md p-4 animate-in fade-in duration-200"
      role="presentation"
      onMouseDown={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-dialog-title"
        className="w-full max-w-md rounded-2xl border bg-card p-6 text-card-foreground shadow-2xl ring-1 ring-border/50 animate-in zoom-in-95 duration-200"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <h2 id="delete-dialog-title" className="text-lg font-bold font-heading text-foreground">
          Delete {title}
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          This record will be permanently removed. This action cannot be undone.
        </p>
        {error ? <p className="mt-3 text-sm text-destructive font-medium">{error}</p> : null}
        <div className="mt-6 flex justify-end gap-2.5">
          <Button type="button" variant="outline" className="rounded-lg px-4" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            className="rounded-lg px-4 font-semibold shadow-xs"
            disabled={pending}
            onClick={onConfirm}
          >
            {pending ? "Deleting..." : "Delete"}
          </Button>
        </div>
      </div>
    </div>
  );
}
