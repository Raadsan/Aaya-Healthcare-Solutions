"use client";

import { useEffect, useState } from "react";

export function HexColorPicker({
  label,
  value,
  disabled,
  onChange,
}: {
  label: string;
  value: string;
  disabled?: boolean;
  onChange: (hex: string) => void;
}) {
  const [text, setText] = useState(value);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setText(value);
  }, [value]);

  function normalizeHex(input: string): string | null {
    let clean = input.trim();
    if (clean.startsWith("#")) clean = clean.slice(1);
    if (/^[0-9a-fA-F]{3}$/.test(clean)) {
      clean = clean
        .split("")
        .map((char) => char + char)
        .join("");
    }
    if (/^[0-9a-fA-F]{6}$/.test(clean)) {
      return `#${clean.toLowerCase()}`;
    }
    return null;
  }

  function handleTextChange(raw: string) {
    setText(raw);
    const normalized = normalizeHex(raw);
    if (normalized) {
      onChange(normalized);
    }
  }

  function handleColorInput(raw: string) {
    setText(raw);
    onChange(raw);
  }

  const isValid = normalizeHex(text) !== null;

  return (
    <div className="space-y-2 rounded-xl border bg-card p-3 shadow-2xs">
      <div className="flex items-center justify-between">
        <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {label}
        </label>
        <span
          className="h-3.5 w-3.5 rounded-full ring-1 ring-border"
          style={{ backgroundColor: isValid ? text : value }}
        />
      </div>

      {/* Main input & picker row */}
      <div className="flex items-center gap-2">
        {/* Native Color Swatch / Trigger */}
        <label
          className={`relative flex h-9 w-10 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-lg border shadow-xs transition-transform hover:scale-105 active:scale-95 ${
            disabled ? "cursor-not-allowed opacity-50" : ""
          }`}
          style={{ backgroundColor: isValid ? text : value }}
          title="Click to open color picker palette"
        >
          <input
            type="color"
            value={isValid ? normalizeHex(text) || "#000000" : value || "#000000"}
            disabled={disabled}
            onChange={(e) => handleColorInput(e.target.value)}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          />
        </label>

        <div className="relative flex-1">
          <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-2.5 text-xs font-semibold text-muted-foreground">
            #
          </span>
          <input
            type="text"
            value={text.startsWith("#") ? text.slice(1) : text}
            disabled={disabled}
            maxLength={7}
            placeholder="0284c7"
            onChange={(e) => handleTextChange(e.target.value)}
            className={`h-9 w-full rounded-lg border bg-background pl-6 pr-2.5 font-mono text-sm uppercase outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 ${
              !isValid && text ? "border-destructive text-destructive" : "border-input"
            }`}
          />
        </div>
      </div>
    </div>
  );
}
