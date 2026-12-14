"use client";

import { useMemo, useState } from "react";

import { getMenuIcon, MENU_ICONS } from "@/lib/menu-icons";

export function IconPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const [query, setQuery] = useState("");
  const Selected = getMenuIcon(value);

  const icons = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return MENU_ICONS;
    return MENU_ICONS.filter(
      (item) => item.label.toLowerCase().includes(term) || item.value.toLowerCase().includes(term),
    );
  }, [query]);

  return (
    <div className="space-y-2 rounded-xl border bg-muted/20 p-3">
      <div className="flex items-center gap-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-background ring-1 ring-border">
          <Selected className="h-4 w-4" />
        </span>
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search icons..."
          className="h-9 flex-1 rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none"
        />
      </div>
      <div className="grid max-h-48 grid-cols-8 gap-1 overflow-y-auto">
        {icons.map((item) => {
          const active = value === item.value;
          return (
            <button
              key={item.value}
              type="button"
              title={item.label}
              onClick={() => onChange(item.value)}
              className={`flex h-9 items-center justify-center rounded-lg transition-colors ${
                active
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <item.Icon className="h-4 w-4" />
            </button>
          );
        })}
      </div>
    </div>
  );
}
