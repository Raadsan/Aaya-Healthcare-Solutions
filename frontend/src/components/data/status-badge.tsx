import { cn } from "cn";

const tones: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-200",
  process: "bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-200",
  confirm: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-200",
  reject: "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-200",
  assigned: "bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-200",
  picked_up: "bg-indigo-100 text-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-200",
  on_the_way: "bg-violet-100 text-violet-800 dark:bg-violet-500/15 dark:text-violet-200",
  delivered: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-200",
  failed: "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-200",
  waiting: "bg-zinc-200 text-zinc-700 dark:bg-zinc-500/20 dark:text-zinc-200",
  reviewing: "bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-200",
  accept: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-200",
  return: "bg-orange-100 text-orange-800 dark:bg-orange-500/15 dark:text-orange-200",
  active: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-200",
  inactive: "bg-zinc-200 text-zinc-700 dark:bg-zinc-500/20 dark:text-zinc-200",
};

export function StatusBadge({ value }: { value: string | null | undefined }) {
  if (!value) return <span className="text-muted-foreground">—</span>;
  return (
    <span className={cn("inline-flex rounded-full px-2 py-0.5 text-xs font-medium capitalize", tones[value] ?? "bg-muted text-foreground")}>
      {value.replaceAll("_", " ")}
    </span>
  );
}
