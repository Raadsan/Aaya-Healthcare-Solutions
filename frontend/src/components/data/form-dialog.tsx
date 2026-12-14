"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Check, HardDrive, Images, Link as LinkIcon, Plus, Search, Star, Trash2, Upload } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { IconPicker } from "@/components/data/icon-picker";
import type { FieldOption, FormField } from "@/components/data/types";
import { resolveImageUrl } from "@/lib/format";

const controlClass =
  "h-9 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

export function ImageFieldControl({
  field = { name: "image", label: "Image", type: "image", placeholder: "https://example.com/image.jpg" },
  value,
  required,
  onChange,
}: {
  field?: Partial<FormField> & { name: string };
  value: string;
  required?: boolean;
  onChange: (name: string, value: string, file?: File | null) => void;
}) {
  const [mode, setMode] = useState<"device" | "url">("device");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const previewUrl = value ? resolveImageUrl(value) : null;

  function handleFileSelected(file: File) {
    setSelectedFile(file);
    const objectUrl = URL.createObjectURL(file);
    onChange(field.name, objectUrl, file);
  }

  function handleClear() {
    setSelectedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    onChange(field.name, "", null);
  }

  function handleUrlChange(url: string) {
    setSelectedFile(null);
    onChange(field.name, url, null);
  }

  return (
    <div className="space-y-2 rounded-xl border bg-muted/20 p-3">
      {/* Choice Selector: Device vs URL */}
      <div className="flex items-center gap-1.5 rounded-lg bg-muted/60 p-1">
        <button
          type="button"
          onClick={() => setMode("device")}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition-colors ${
            mode === "device"
              ? "bg-background text-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <HardDrive className="h-3.5 w-3.5" />
          Choose from Device
        </button>
        <button
          type="button"
          onClick={() => setMode("url")}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition-colors ${
            mode === "url"
              ? "bg-background text-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <LinkIcon className="h-3.5 w-3.5" />
          Image URL
        </button>
      </div>

      {/* Device Mode */}
      {mode === "device" && (
        <div className="space-y-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFileSelected(file);
            }}
          />

          {!previewUrl ? (
            <div
              onClick={() => fileInputRef.current?.click()}
              className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-input p-5 text-center transition-colors hover:border-primary/50 hover:bg-muted/40"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Upload className="h-5 w-5" />
              </div>
              <p className="mt-2 text-xs font-semibold">Click to select image from device</p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">PNG, JPG, WEBP or GIF (Max 2MB)</p>
            </div>
          ) : (
            <div className="relative overflow-hidden rounded-lg border bg-background p-2">
              <div className="flex items-center gap-3">
                <img
                  src={previewUrl}
                  alt="Selected preview"
                  className="h-16 w-24 rounded object-cover ring-1 ring-border"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium">
                    {selectedFile?.name || "Image selected"}
                  </p>
                  {selectedFile?.size ? (
                    <p className="text-[11px] text-muted-foreground">
                      {(selectedFile.size / 1024).toFixed(1)} KB
                    </p>
                  ) : (
                    <p className="text-[11px] text-muted-foreground">Current image</p>
                  )}
                  <div className="mt-1.5 flex gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="text-xs font-medium text-primary hover:underline"
                    >
                      Change image
                    </button>
                    <button
                      type="button"
                      onClick={handleClear}
                      className="flex items-center gap-1 text-xs text-destructive hover:underline"
                    >
                      <Trash2 className="h-3 w-3" />
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
          {required && !value ? (
            <input
              type="text"
              required
              value=""
              className="sr-only"
              onChange={() => undefined}
            />
          ) : null}
        </div>
      )}

      {/* URL Mode */}
      {mode === "url" && (
        <div className="space-y-2">
          <Input
            type="url"
            placeholder="https://example.com/image.jpg"
            value={value && !value.startsWith("blob:") ? value : ""}
            required={required && !value}
            onChange={(e) => handleUrlChange(e.target.value)}
          />
          {previewUrl && !previewUrl.startsWith("blob:") ? (
            <div className="flex items-center gap-3 rounded-lg border bg-background p-2">
              <img
                src={previewUrl}
                alt="URL Preview"
                className="h-12 w-20 rounded object-cover ring-1 ring-border"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).style.display = "none";
                }}
              />
              <span className="truncate text-xs text-muted-foreground">Preview ready</span>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}

type GalleryItem = {
  id: string;
  file?: File;
  preview: string;
  name: string;
  size?: number;
  isPrimary: boolean;
};

function GalleryFieldControl({
  field,
  value,
  onChange,
}: {
  field: FormField;
  value: string;
  onChange: (name: string, value: string, file?: File | null, galleryFiles?: File[]) => void;
}) {
  const [items, setItems] = useState<GalleryItem[]>(() => {
    if (value) {
      return [{ id: "init-0", preview: value, name: "Current cover image", isPrimary: true }];
    }
    return [];
  });
  const [urlInput, setUrlInput] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  function sync(nextItems: GalleryItem[]) {
    setItems(nextItems);
    const primary = nextItems.find((it) => it.isPrimary) || nextItems[0];
    const primaryFile = primary?.file || null;
    const primaryPreview = primary?.preview || "";
    const galleryFiles = nextItems
      .filter((it) => it !== primary && it.file)
      .map((it) => it.file as File);

    onChange(field.name, primaryPreview, primaryFile, galleryFiles);
  }

  function handleFiles(files: FileList | null) {
    if (!files?.length) return;
    const newItems: GalleryItem[] = Array.from(files).map((file, idx) => ({
      id: `${Date.now()}-${idx}-${Math.random()}`,
      file,
      preview: URL.createObjectURL(file),
      name: file.name,
      size: file.size,
      isPrimary: items.length === 0 && idx === 0,
    }));
    const next = [...items, ...newItems];
    if (!next.some((it) => it.isPrimary) && next.length > 0) {
      next[0].isPrimary = true;
    }
    sync(next);
  }

  function handleSetPrimary(id: string) {
    const next = items.map((it) => ({
      ...it,
      isPrimary: it.id === id,
    }));
    sync(next);
  }

  function handleRemove(id: string) {
    const next = items.filter((it) => it.id !== id);
    if (next.length > 0 && !next.some((it) => it.isPrimary)) {
      next[0].isPrimary = true;
    }
    sync(next);
  }

  function handleAddUrl() {
    if (!urlInput.trim()) return;
    const newItem: GalleryItem = {
      id: `${Date.now()}-${Math.random()}`,
      preview: urlInput.trim(),
      name: "URL Image",
      isPrimary: items.length === 0,
    };
    const next = [...items, newItem];
    setUrlInput("");
    sync(next);
  }

  return (
    <div className="space-y-3 rounded-xl border bg-muted/20 p-3.5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
          <Images className="h-4 w-4 text-primary" />
          Product Gallery ({items.length} images)
        </span>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-1 rounded-lg bg-primary px-2.5 py-1 text-xs font-semibold text-primary-foreground shadow-xs hover:bg-primary/90"
        >
          <Upload className="h-3 w-3" />
          Add from Device
        </button>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />

      {/* Gallery Cards Grid */}
      {items.length === 0 ? (
        <div
          onClick={() => fileInputRef.current?.click()}
          className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-input p-6 text-center transition-colors hover:border-primary/50 hover:bg-muted/40"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Images className="h-5 w-5" />
          </div>
          <p className="mt-2 text-xs font-semibold">Click to select multiple product images from device</p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">Select multiple images at once (PNG, JPG, WEBP)</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {items.map((item, idx) => (
            <div
              key={item.id}
              className={`relative flex flex-col justify-between overflow-hidden rounded-xl border bg-background p-2 transition-all ${
                item.isPrimary
                  ? "border-primary ring-2 ring-primary/40 shadow-xs"
                  : "border-border/80 hover:border-border"
              }`}
            >
              {/* Primary badge */}
              <div className="flex items-center justify-between mb-1.5">
                {item.isPrimary ? (
                  <span className="inline-flex items-center gap-1 rounded-md bg-primary px-1.5 py-0.5 text-[10px] font-bold text-primary-foreground">
                    <Star className="h-2.5 w-2.5 fill-current" />
                    First / Cover
                  </span>
                ) : (
                  <span className="text-[10px] font-medium text-muted-foreground">
                    #{idx + 1}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => handleRemove(item.id)}
                  className="rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                  title="Remove image"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Thumbnail */}
              <div className="flex items-center justify-center overflow-hidden rounded-lg bg-muted/30 h-24">
                <img
                  src={resolveImageUrl(item.preview)}
                  alt={item.name}
                  className="h-full w-full object-contain"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).style.display = "none";
                  }}
                />
              </div>

              {/* Details & Action */}
              <div className="mt-2 pt-1 border-t border-border/50">
                <p className="truncate text-[11px] font-medium text-foreground" title={item.name}>
                  {item.name}
                </p>
                {!item.isPrimary ? (
                  <button
                    type="button"
                    onClick={() => handleSetPrimary(item.id)}
                    className="mt-1 w-full rounded-md border border-primary/30 py-1 text-[11px] font-semibold text-primary hover:bg-primary/10 transition-colors"
                  >
                    Set as First
                  </button>
                ) : (
                  <p className="mt-1 text-center text-[10px] font-medium text-primary">
                    ★ Main Display
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add via URL option */}
      <div className="flex items-center gap-2 border-t border-border/50 pt-2.5">
        <Input
          type="url"
          placeholder="Or paste an image URL..."
          value={urlInput}
          className="h-8 text-xs"
          onChange={(e) => setUrlInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleAddUrl();
            }
          }}
        />
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-8 text-xs"
          onClick={handleAddUrl}
        >
          <Plus className="h-3 w-3 mr-1" />
          Add URL
        </Button>
      </div>
    </div>
  );
}

function DependentSelect({
  field,
  parentValue,
  value,
  onChange,
}: {
  field: FormField;
  parentValue: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const [options, setOptions] = useState<FieldOption[]>(field.options ?? []);
  const [loading, setLoading] = useState(false);
  const loaderRef = useRef(field.loadOptions);
  loaderRef.current = field.loadOptions;

  useEffect(() => {
    const loader = loaderRef.current;
    if (!loader) {
      setOptions(field.options ?? []);
      return;
    }
    if (field.optionsDependsOn && !parentValue) {
      setOptions([]);
      return;
    }
    let active = true;
    setLoading(true);
    Promise.resolve(loader(parentValue))
      .then((next) => {
        if (active) setOptions(next);
      })
      .catch(() => {
        if (active) setOptions([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [field.name, field.optionsDependsOn, parentValue]);

  const waitingForParent = Boolean(field.optionsDependsOn && !parentValue);
  const placeholder = waitingForParent
    ? field.emptyOptionLabel || "Select warehouse first"
    : loading
      ? "Loading..."
      : options.length === 0 && field.loadOptions
        ? "No stock in this warehouse"
        : "Select";

  return (
    <select
      className={controlClass}
      required={field.required}
      disabled={waitingForParent || loading}
      value={value}
      onChange={(event) => onChange(event.target.value)}
    >
      <option value="">{placeholder}</option>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}

function SearchableSelectControl({
  field,
  value,
  onChange,
}: {
  field: FormField;
  value: string;
  onChange: (value: string) => void;
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const options = field.options ?? [];
  const selectedOption = options.find((opt) => opt.value === value);

  const filtered = options.filter((opt) =>
    opt.label.toLowerCase().includes(searchQuery.toLowerCase())
  );

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className={`${controlClass} flex items-center justify-between text-left cursor-pointer`}
      >
        <span className={selectedOption ? "text-foreground truncate" : "text-muted-foreground truncate"}>
          {selectedOption ? selectedOption.label : field.placeholder || "Select an option..."}
        </span>
        <Search className="size-3.5 text-muted-foreground shrink-0 ml-2" />
      </button>

      {field.required && !value && (
        <input
          type="text"
          required
          value=""
          className="sr-only"
          onChange={() => undefined}
        />
      )}

      {isOpen && (
        <div className="absolute left-0 right-0 top-full z-50 mt-1 max-h-60 overflow-hidden rounded-xl border bg-popover text-popover-foreground shadow-2xl">
          <div className="p-2 border-b bg-muted/30">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Type to search..."
                className="h-8 w-full rounded-lg border bg-background pl-8 pr-2.5 text-xs outline-none focus:border-primary"
              />
            </div>
          </div>
          <div className="max-h-48 overflow-y-auto p-1 divide-y divide-border/40">
            {filtered.length === 0 ? (
              <p className="p-3 text-center text-xs text-muted-foreground">No matches found</p>
            ) : (
              filtered.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setIsOpen(false);
                    setSearchQuery("");
                  }}
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs text-left transition-colors hover:bg-muted ${
                    opt.value === value ? "bg-primary/10 text-primary font-semibold" : "text-foreground"
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {opt.value === value ? <Check className="size-3.5 text-primary shrink-0 ml-1.5" /> : null}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function FormDialog({
  title,
  fields,
  values,
  error,
  pending,
  onChange,
  onClose,
  onSubmit,
}: {
  title: string;
  fields: FormField[];
  values: Record<string, string>;
  error: string | null;
  pending: boolean;
  onChange: (name: string, value: string, file?: File | null, galleryFiles?: File[]) => void;
  onClose: () => void;
  onSubmit: () => void;
}) {
  function submit(event: FormEvent) {
    event.preventDefault();
    onSubmit();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md p-4 animate-in fade-in duration-200"
      role="presentation"
      onMouseDown={onClose}
    >
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="form-dialog-title"
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border bg-card p-6 text-card-foreground shadow-2xl ring-1 ring-border/50 animate-in zoom-in-95 duration-200"
        onMouseDown={(event) => event.stopPropagation()}
        onSubmit={submit}
      >
        <h2 id="form-dialog-title" className="text-xl font-bold font-heading tracking-tight text-foreground">
          {title}
        </h2>
        <div className="mt-4 grid gap-3">
          {fields.map((field) => {
            if (field.dependsOn) {
              const depVal = values[field.dependsOn.field];
              if (depVal !== field.dependsOn.value) return null;
            }

            const isGalleryField = field.type === "gallery";
            const isImageField = field.type === "image" || (field.name === "imageUrl" && field.type !== "gallery");
            const currentValue = values[field.name] ?? "";

            return (
              <label key={field.name} className="grid gap-1.5 text-sm font-medium">
                {field.label}
                {isGalleryField ? (
                  <GalleryFieldControl
                    field={field}
                    value={currentValue}
                    onChange={onChange}
                  />
                ) : isImageField ? (
                  <ImageFieldControl
                    field={field}
                    value={currentValue}
                    required={field.required}
                    onChange={(name, val, file) => onChange(name, val, file)}
                  />
                ) : field.type === "searchable-select" ? (
                  <SearchableSelectControl
                    field={field}
                    value={currentValue}
                    onChange={(val) => onChange(field.name, val)}
                  />
                ) : field.type === "textarea" ? (
                  <textarea
                    className={`${controlClass} min-h-24 py-2`}
                    required={field.required}
                    value={currentValue}
                    onChange={(event) => onChange(field.name, event.target.value)}
                  />
                ) : field.type === "select" ? (
                  <DependentSelect
                    key={`${field.name}-${field.optionsDependsOn ? values[field.optionsDependsOn] ?? "" : "static"}`}
                    field={field}
                    parentValue={field.optionsDependsOn ? values[field.optionsDependsOn] ?? "" : ""}
                    value={currentValue}
                    onChange={(val) => onChange(field.name, val)}
                  />
                ) : field.type === "icon" ? (
                  <IconPicker value={currentValue} onChange={(next) => onChange(field.name, next)} />
                ) : (
                  <Input
                    type={field.type === "datetime" ? "datetime-local" : field.type}
                    required={field.required}
                    value={currentValue}
                    onChange={(event) => onChange(field.name, event.target.value)}
                  />
                )}
              </label>
            );
          })}
        </div>
        {error ? <p className="mt-3 text-sm text-destructive">{error}</p> : null}
        <div className="mt-5 flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={pending}>
            {pending ? "Saving..." : "Save"}
          </Button>
        </div>
      </form>
    </div>
  );
}
