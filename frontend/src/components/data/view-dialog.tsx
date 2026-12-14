"use client";

import { useEffect, useState } from "react";
import { ExternalLink, Eye, Images, MapPin, Package, Pencil, Star, Truck, User, Users, X } from "lucide-react";

import { getData } from "@/api/http";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/data/status-badge";
import type { FormField } from "@/components/data/types";
import { money, resolveImageUrl, when } from "@/lib/format";

type OrderItem = {
  id?: number;
  productId?: number;
  productName?: string;
  name?: string;
  variantName?: string;
  quantity: number;
  unitPrice?: number;
  price?: number;
  discountPercent?: number;
  lineTotal?: number;
};

type DeliveryInfo = {
  id?: number;
  status?: string;
  assignedAt?: string | null;
  pickedUpAt?: string | null;
  deliveredAt?: string | null;
  notes?: string | null;
  driver?: {
    id?: number;
    vehicleType?: string;
    plateNumber?: string;
    city?: string;
    user?: {
      id?: number;
      fullName?: string;
      phone?: string;
    };
  } | null;
};

type AddressInfo = {
  id?: number;
  fullName?: string;
  name?: string;
  phone?: string;
  street?: string;
  city?: string;
  state?: string;
  country?: string;
  postalCode?: string;
};

type CustomerInfo = {
  id?: number;
  name?: string;
  customerCode?: string;
  email?: string;
  phone?: string;
};

type GalleryImage = {
  id?: number;
  url: string;
  sortOrder?: number;
  isPrimary?: boolean;
};

const HIDDEN_VIEW_KEYS = new Set([
  "password",
  "createdAt",
  "updatedAt",
  "images",
  "imageUrl",
  "subcategoryId",
  "sourceLineKey",
  "movementKey",
  "version",
  "_count",
  "reviews",
]);

const VIEW_LABELS: Record<string, string> = {
  quantityDelta: "Quantity",
  valueDeltaBase: "Value",
  baseQuantity: "Quantity",
  quantityOnHand: "On hand",
  quantityReserved: "Reserved",
  occurredAt: "When",
  snapshotAt: "Counted at",
  expiresAt: "Expires",
  orderLine: "Order",
  stockMovementSerial_movement: "Serials",
  stockCountLine_count: "Counted lines",
  stockAdjustmentLine_adjustment: "Lines",
  stockTransferLine_transfer: "Lines",
};

function prettyViewLabel(key: string) {
  if (VIEW_LABELS[key]) return VIEW_LABELS[key];
  return key
    .replace(/_/g, " ")
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, (str) => str.toUpperCase())
    .trim();
}

function objectLabel(value: Record<string, unknown>): string | null {
  if (typeof value.name === "string" && value.name) return value.name;
  if (typeof value.fullName === "string" && value.fullName) return value.fullName;
  if (typeof value.title === "string" && value.title) return value.title;
  if (typeof value.number === "string" && value.number) return value.number;
  if (typeof value.orderNumber === "string" && value.orderNumber) return value.orderNumber;
  if (typeof value.productName === "string" && value.productName) return value.productName;
  if (typeof value.lotNumber === "string" && value.lotNumber) return value.lotNumber;
  if (typeof value.serialNumber === "string" && value.serialNumber) return value.serialNumber;
  const product = value.product as { name?: string } | undefined;
  const order = value.order as { orderNumber?: string } | undefined;
  const serial = value.serial as { serialNumber?: string } | undefined;
  const counted = value.countedQuantity;
  const expected = value.expectedQuantity;
  if (counted !== undefined || expected !== undefined) {
    const name = product?.name || "Product";
    return `${name}: counted ${Number(counted ?? 0)}, system ${Number(expected ?? 0)}`;
  }
  const parts = [product?.name, order?.orderNumber, serial?.serialNumber].filter(Boolean);
  return parts.length ? parts.join(" · ") : null;
}

function humanizeValue(_key: string, val: unknown): string {
  if (val === null || val === undefined || val === "") return "—";
  if (Array.isArray(val)) {
    if (val.length === 0) return "—";
    const labels = val
      .map((item) => (item && typeof item === "object" ? objectLabel(item as Record<string, unknown>) : String(item)))
      .filter((item): item is string => Boolean(item));
    return labels.length ? labels.join(", ") : `${val.length} item(s)`;
  }
  if (typeof val === "object") {
    return objectLabel(val as Record<string, unknown>) || "—";
  }
  return String(val);
}

export function ViewDialog<T extends { id: number; [key: string]: unknown }>({
  title,
  row,
  fields,
  onClose,
  onEdit,
}: {
  title: string;
  row: T;
  fields?: FormField[];
  onClose: () => void;
  onEdit?: (row: T) => void;
}) {
  const [data, setData] = useState<T>(row);

  useEffect(() => {
    setData(row);
    // If it's a product, fetch fresh details to ensure all gallery images and category relations are loaded
    if (title.toLowerCase().includes("product") && row.id) {
      getData<T>(`/products/${row.id}`)
        .then((fresh) => {
          if (fresh) setData(fresh);
        })
        .catch(() => undefined);
    }
    // If it's a discount, fetch fresh details to ensure product and customer relations are loaded
    if (title.toLowerCase().includes("discount") && row.id) {
      getData<T>(`/product-discounts/${row.id}`)
        .then((fresh) => {
          if (fresh) setData(fresh);
        })
        .catch(() => undefined);
    }
  }, [row, title]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  // Collect all images (gallery images + primary imageUrl)
  const allImages: Array<{ url: string; isPrimary: boolean; id?: number }> = [];

  const rawImages = (Array.isArray(data.images) ? data.images : []) as GalleryImage[];
  for (const img of rawImages) {
    if (img?.url && !allImages.some((i) => i.url === img.url)) {
      allImages.push({
        url: img.url,
        isPrimary: Boolean(img.isPrimary || img.url === data.imageUrl),
        id: img.id,
      });
    }
  }

  const primaryUrl = (data.imageUrl ||
    data.logoUrl ||
    data.imageSource ||
    data.profileImage ||
    data.image) as string | undefined;

  if (primaryUrl && typeof primaryUrl === "string" && !allImages.some((i) => i.url === primaryUrl)) {
    allImages.unshift({
      url: primaryUrl,
      isPrimary: true,
    });
  }

  const [activeImage, setActiveImage] = useState<string | undefined>(
    allImages.find((img) => img.isPrimary)?.url || allImages[0]?.url || primaryUrl,
  );

  useEffect(() => {
    if (allImages.length > 0 && (!activeImage || !allImages.some((i) => i.url === activeImage))) {
      setActiveImage(allImages.find((img) => img.isPrimary)?.url || allImages[0]?.url);
    }
  }, [allImages, activeImage]);

  // Header display name
  const headerName =
    (data.name as string) ||
    (data.title as string) ||
    (data.fullName as string) ||
    (data.orderNumber as string) ||
    `${title} #${data.id}`;

  const isProduct =
    title.toLowerCase().includes("product") ||
    data.price !== undefined ||
    data.costPrice !== undefined;

  const [productDiscount, setProductDiscount] = useState<{
    percent: number;
    startAt?: string;
    endAt?: string;
    targetType?: string;
    customer?: { name?: string };
  } | null>(null);

  useEffect(() => {
    if (!isProduct || !data.id) return;
    if (Array.isArray(data.discounts) && data.discounts.length > 0) {
      setProductDiscount(data.discounts[0]);
    } else {
      getData<{ items: Array<any> }>(`/product-discounts?productId=${data.id}&current=true`)
        .then((res) => {
          if (res?.items?.[0]) {
            setProductDiscount(res.items[0]);
          }
        })
        .catch(() => undefined);
    }
  }, [isProduct, data.id, data.discounts]);

  // Helper to format values
  function formatFieldValue(
    key: string,
    val: unknown,
    options?: Array<{ label: string; value: string }>,
  ): React.ReactNode {
    if (val === null || val === undefined || val === "") return <span className="text-muted-foreground">—</span>;

    // Customer Name Helper
    if (key === "customerId" || key === "customer") {
      if (data.targetType === "all" && (!val || val === "all")) {
        return <span className="text-muted-foreground italic">N/A (All Users / Dhammaan Macaamiisha)</span>;
      }
      if (data.customer && typeof data.customer === "object") {
        const cust = data.customer as { name?: string; fullName?: string; phone?: string; email?: string; customerCode?: string };
        const name = cust.name || cust.fullName;
        if (name) {
          return (
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-primary">
                <User className="h-3.5 w-3.5" />
              </span>
              <span className="font-semibold text-foreground">{name}</span>
              {cust.phone ? <span className="text-xs text-muted-foreground">({cust.phone})</span> : null}
              {cust.customerCode ? (
                <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-mono text-muted-foreground">
                  {cust.customerCode}
                </span>
              ) : null}
            </div>
          );
        }
      }
      if (options && options.length > 0) {
        const matched = options.find((opt) => String(opt.value) === String(val));
        if (matched) {
          return (
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-primary">
                <User className="h-3.5 w-3.5" />
              </span>
              <span className="font-semibold text-foreground">{matched.label}</span>
            </div>
          );
        }
      }
    }

    // Product Name Helper
    if (key === "productId" || key === "product") {
      if (data.product && typeof data.product === "object") {
        const prod = data.product as { name?: string; title?: string };
        if (prod.name || prod.title) {
          return (
            <div className="flex items-center gap-2">
              <Package className="h-4 w-4 text-primary shrink-0" />
              <span className="font-semibold text-foreground">{prod.name || prod.title}</span>
            </div>
          );
        }
      }
      if (options && options.length > 0) {
        const matched = options.find((opt) => String(opt.value) === String(val));
        if (matched) {
          return (
            <div className="flex items-center gap-2">
              <Package className="h-4 w-4 text-primary shrink-0" />
              <span className="font-semibold text-foreground">{matched.label}</span>
            </div>
          );
        }
      }
    }

    // Target Audience Helper
    if (key === "targetType") {
      if (val === "all") {
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            <Users className="h-3.5 w-3.5" />
            All Users (Dhammaan Macaamiisha)
          </span>
        );
      }
      if (val === "individual") {
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-500/10 px-2.5 py-1 text-xs font-semibold text-blue-600 dark:text-blue-400">
            <User className="h-3.5 w-3.5" />
            Individual Customer (Qof Gaar ah)
          </span>
        );
      }
    }

    // Percent Helper
    if (key === "percent") {
      return <span className="font-bold text-emerald-600 dark:text-emerald-400">{String(val)}% OFF</span>;
    }

    // Category / Relation Name helpers
    if (key === "categoryId" && data.category && typeof data.category === "object") {
      const cat = data.category as { name?: string };
      return <span className="font-semibold text-foreground">{cat.name || String(val)}</span>;
    }
    if (key === "subcategoryId" && data.subcategory && typeof data.subcategory === "object") {
      const sub = data.subcategory as { name?: string };
      return <span className="font-semibold text-foreground">{sub.name || String(val)}</span>;
    }
    if (key === "roleId" && data.role && typeof data.role === "object") {
      const role = data.role as { name?: string };
      return <span className="font-semibold text-foreground">{role.name || String(val)}</span>;
    }

    // 1. Order Items Table
    if (key === "items" && Array.isArray(val)) {
      const items = val as OrderItem[];
      if (items.length === 0) return <span className="text-muted-foreground">No items in order.</span>;
      return (
        <div className="overflow-hidden rounded-xl border bg-background shadow-2xs">
          <table className="w-full text-left text-xs">
            <thead className="border-b bg-muted/60 text-muted-foreground">
              <tr>
                <th className="px-3.5 py-2.5 font-semibold">Product</th>
                <th className="px-3.5 py-2.5 text-center font-semibold">Qty</th>
                <th className="px-3.5 py-2.5 text-right font-semibold">Unit Price</th>
                <th className="px-3.5 py-2.5 text-right font-semibold">Line Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {items.map((item, index) => {
                const uPrice = Number(item.unitPrice ?? item.price ?? 0);
                const lTotal = Number(item.lineTotal ?? item.quantity * uPrice);
                return (
                  <tr key={item.id ?? index} className="transition-colors hover:bg-muted/30">
                    <td className="px-3.5 py-2.5 font-medium">
                      <div className="flex items-center gap-2">
                        <Package className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        <div>
                          <p className="font-semibold text-foreground">
                            {item.productName || item.name || `Item #${item.productId ?? index + 1}`}
                          </p>
                          {item.variantName ? (
                            <p className="text-[11px] text-muted-foreground">{item.variantName}</p>
                          ) : null}
                        </div>
                      </div>
                    </td>
                    <td className="px-3.5 py-2.5 text-center font-mono font-semibold">{item.quantity}</td>
                    <td className="px-3.5 py-2.5 text-right text-muted-foreground">{money(uPrice)}</td>
                    <td className="px-3.5 py-2.5 text-right font-bold text-foreground">{money(lTotal)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      );
    }

    // 2. Delivery Object
    if (key === "delivery" && typeof val === "object" && val !== null) {
      const delivery = val as DeliveryInfo;
      const driver = delivery.driver;
      return (
        <div className="space-y-2 rounded-xl border bg-muted/20 p-3.5 text-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 font-semibold text-muted-foreground">
              <Truck className="h-4 w-4 text-primary" />
              <span>Status:</span>
            </div>
            <StatusBadge value={delivery.status || "pending"} />
          </div>
          {driver ? (
            <div className="border-t border-border/60 pt-2 space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-foreground">
                  {driver.user?.fullName || "Assigned Driver"}
                </span>
                {driver.user?.phone ? (
                  <span className="font-mono text-muted-foreground">{driver.user.phone}</span>
                ) : null}
              </div>
              <p className="text-muted-foreground">
                Vehicle: {driver.vehicleType || "Vehicle"} {driver.plateNumber ? `(${driver.plateNumber})` : ""}
              </p>
            </div>
          ) : (
            <p className="text-muted-foreground italic">No driver assigned yet.</p>
          )}
          {delivery.deliveredAt ? (
            <p className="text-[11px] text-muted-foreground border-t border-border/60 pt-1.5">
              Delivered: {when(delivery.deliveredAt)}
            </p>
          ) : null}
        </div>
      );
    }

    // 3. Address Object
    if (key === "address" && typeof val === "object" && val !== null) {
      const address = val as AddressInfo;
      return (
        <div className="space-y-1 rounded-xl border bg-muted/20 p-3.5 text-xs">
          <div className="flex items-center gap-1.5 font-semibold text-foreground">
            <MapPin className="h-3.5 w-3.5 text-primary shrink-0" />
            <span>{address.fullName || address.name || "Customer Address"}</span>
          </div>
          {address.phone ? <p className="font-mono text-muted-foreground pl-5">Phone: {address.phone}</p> : null}
          <p className="text-muted-foreground pl-5">
            {[address.street, address.city, address.state, address.postalCode, address.country]
              .filter(Boolean)
              .join(", ") || "—"}
          </p>
        </div>
      );
    }

    // 4. Customer Object
    if (key === "customer" && typeof val === "object" && val !== null) {
      const customer = val as CustomerInfo;
      return (
        <div className="space-y-1 rounded-xl border bg-muted/20 p-3.5 text-xs">
          <div className="flex items-center gap-1.5 font-semibold text-foreground">
            <User className="h-3.5 w-3.5 text-primary shrink-0" />
            <span>{customer.name || "Customer"}</span>
            {customer.customerCode ? (
              <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
                {customer.customerCode}
              </span>
            ) : null}
          </div>
          {customer.phone ? <p className="font-mono text-muted-foreground pl-5">Phone: {customer.phone}</p> : null}
          {customer.email ? <p className="text-muted-foreground pl-5">Email: {customer.email}</p> : null}
        </div>
      );
    }

    // Booleans
    if (typeof val === "boolean") {
      return (
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
            val ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" : "bg-muted text-muted-foreground"
          }`}
        >
          {val ? "Active / Yes" : "Inactive / No"}
        </span>
      );
    }

    // Status
    if (key === "status" || key.toLowerCase().includes("status")) {
      return <StatusBadge value={String(val)} />;
    }

    // Money
    if (
      key === "price" ||
      key === "revenue" ||
      key === "total" ||
      key === "subtotal" ||
      key === "taxAmount" ||
      key === "discountAmount" ||
      key === "compareAtPrice" ||
      key === "costPrice"
    ) {
      return <span className="font-semibold text-foreground">{money(Number(val))}</span>;
    }

    // Dates
    if (
      (typeof val === "string" && /^\d{4}-\d{2}-\d{2}T/.test(val)) ||
      key.endsWith("At") ||
      key.endsWith("Date")
    ) {
      return <span className="text-sm font-medium">{when(String(val))}</span>;
    }

    // URLs
    if (typeof val === "string" && (val.startsWith("http://") || val.startsWith("https://"))) {
      return (
        <a
          href={val}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-primary hover:underline"
        >
          <span className="truncate max-w-[280px]">{val}</span>
          <ExternalLink className="h-3 w-3 shrink-0" />
        </a>
      );
    }

    // Options Fallback for Select Fields
    if (options && options.length > 0) {
      const matched = options.find((opt) => String(opt.value) === String(val));
      if (matched) {
        return <span className="font-semibold text-foreground">{matched.label}</span>;
      }
    }

    if (typeof val === "object" && val !== null) {
      return <span className="font-medium text-foreground">{humanizeValue(key, val)}</span>;
    }

    return String(val);
  }

  type DisplayEntry = {
    label: string;
    key: string;
    value: unknown;
    options?: Array<{ label: string; value: string }>;
  };

  // Determine which fields to display
  const displayEntries: DisplayEntry[] = [];

  if (fields && fields.length > 0) {
    for (const f of fields) {
      if (f.type === "password") continue;
      // Do NOT print redundant raw image URL link in fields grid because all images are interactively displayed at top!
      if (f.name === "imageUrl" || f.type === "gallery" || f.type === "image" || f.name === "images") {
        continue;
      }
      displayEntries.push({
        label: f.label,
        key: f.name,
        value: data[f.name],
        options: f.options,
      });
    }
  } else {
    // Show all data keys except internal metadata and images already at top
    for (const [k, v] of Object.entries(data)) {
      if (HIDDEN_VIEW_KEYS.has(k) || k.endsWith("Id")) continue;
      if (v === null || v === undefined || v === "") continue;
      if (Array.isArray(v) && v.length === 0) continue;
      displayEntries.push({
        label: prettyViewLabel(k),
        key: k,
        value: v,
      });
    }
  }

  if (isProduct) {
    displayEntries.push({
      label: "Active Discount",
      key: "activeDiscount",
      value: productDiscount
        ? `${productDiscount.percent}% OFF (${productDiscount.targetType === "individual" ? `Individual: ${productDiscount.customer?.name || "Customer"}` : "All Users"})`
        : "No active discount (0%)",
    });
  }

  // Audit trail info
  const createdAtVal = data.createdAt ? when(String(data.createdAt)) : null;
  const updatedAtVal = data.updatedAt ? when(String(data.updatedAt)) : null;
  const createdByVal = (data.createdBy as string) || (data.author as string) || (data.creator as string) || "System Admin";
  const updatedByVal = (data.updatedBy as string) || (data.editor as string) || "System Admin";
  const hasAuditTrail = Boolean(createdAtVal || updatedAtVal || data.createdBy || data.updatedBy);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md p-4 animate-in fade-in duration-200"
      role="presentation"
      onMouseDown={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="view-dialog-title"
        className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border bg-card p-6 text-card-foreground shadow-2xl ring-1 ring-border/50 animate-in zoom-in-95 duration-200"
        onMouseDown={(event) => event.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Eye className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {title} Details
                </span>
                <span className="rounded-md bg-muted px-1.5 py-0.5 text-xs text-muted-foreground font-mono">
                  #{data.id}
                </span>
              </div>
              <h2 id="view-dialog-title" className="text-lg font-bold font-heading tracking-tight text-foreground">
                {title} Details: {headerName}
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

        {/* Featured Image & Gallery Preview */}
        {allImages.length > 0 ? (
          <div className="mt-4 overflow-hidden rounded-xl border bg-muted/20 p-3 space-y-3">
            {/* Main active image preview */}
            <div className="flex flex-col items-center justify-center bg-background rounded-xl p-2 border shadow-xs h-64">
              <img
                src={resolveImageUrl(activeImage || allImages[0].url)}
                alt={String(headerName)}
                className="max-h-60 w-full object-contain rounded-lg"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).style.display = "none";
                }}
              />
            </div>

            {/* Thumbnails row: displays ALL images with clickable selection */}
            {allImages.length > 1 ? (
              <div className="space-y-1.5">
                <p className="text-[11px] font-medium text-muted-foreground">Click any image to view:</p>
                <div className="flex flex-wrap gap-2 overflow-x-auto pb-1">
                  {allImages.map((img, idx) => {
                    const isSelected = (activeImage || allImages[0].url) === img.url;
                    return (
                      <button
                        key={img.id ?? idx}
                        type="button"
                        onClick={() => setActiveImage(img.url)}
                        className={`group relative overflow-hidden rounded-lg border-2 transition-all hover:scale-105 ${
                          isSelected
                            ? "border-primary ring-2 ring-primary/40 shadow-xs"
                            : "border-border/80 hover:border-border"
                        }`}
                      >
                        <img
                          src={resolveImageUrl(img.url)}
                          alt={`Thumbnail ${idx + 1}`}
                          className="h-14 w-14 object-cover"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).style.display = "none";
                          }}
                        />
                        {img.isPrimary ? (
                          <span className="absolute top-0 right-0 bg-primary px-1 py-0.2 text-[8px] font-bold text-primary-foreground rounded-bl">
                            ★ 1st
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </div>
        ) : null}

        {/* Active Product Discount Highlight */}
        {isProduct && productDiscount ? (
          <div className="mt-4 flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-emerald-950 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-200">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 font-bold text-sm">
                %{productDiscount.percent}
              </span>
              <div>
                <p className="font-bold text-sm">Active Product Discount: {productDiscount.percent}% OFF</p>
                <p className="text-xs text-muted-foreground">
                  Target: {productDiscount.targetType === "individual" ? `Customer (${productDiscount.customer?.name || "Individual"})` : "All Users"}
                  {productDiscount.endAt ? ` • Ends ${when(productDiscount.endAt)}` : ""}
                </p>
              </div>
            </div>
            <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-xs font-semibold text-white">
              Active
            </span>
          </div>
        ) : null}

        {Array.isArray((data as { reviews?: Array<{ id: number; rating: number; comment?: string | null; customer?: { name?: string } }> }).reviews) &&
        ((data as { reviews: unknown[] }).reviews?.length ?? 0) > 0 ? (
          <div className="mt-4 rounded-xl border p-3">
            <p className="text-sm font-semibold">Reviews & ratings</p>
            <ul className="mt-2 space-y-2">
              {(data as { reviews: Array<{ id: number; rating: number; comment?: string | null; customer?: { name?: string } }> }).reviews.map((review) => (
                <li key={review.id} className="rounded-lg bg-muted/30 px-3 py-2 text-sm">
                  <p className="font-medium">
                    {review.customer?.name || "Customer"} · {review.rating}/5
                  </p>
                  {review.comment ? <p className="text-muted-foreground">{review.comment}</p> : null}
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {/* Details Grid */}
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {displayEntries.map((item) => {
            const isWide =
              item.key === "items" ||
              item.key === "delivery" ||
              item.key === "address" ||
              item.key === "customer" ||
              (typeof item.value === "string" &&
                (item.value.length > 50 ||
                  item.key.toLowerCase().includes("description") ||
                  item.key.toLowerCase().includes("note")));
            return (
              <div
                key={item.key}
                className={`space-y-1.5 ${isWide ? "sm:col-span-2" : ""}`}
              >
                <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  {item.label}
                </label>
                <div className="min-h-10 rounded-lg border border-input bg-muted/20 px-3.5 py-2 text-sm font-medium text-foreground">
                  {formatFieldValue(item.key, item.value, item.options)}
                </div>
              </div>
            );
          })}
        </div>

        {/* Audit Trail Section */}
        {hasAuditTrail ? (
          <div className="mt-5 rounded-xl border border-sky-200/60 bg-sky-50/25 p-4 dark:border-sky-800/40 dark:bg-sky-950/20">
            <h4 className="text-sm font-bold font-heading text-primary">Audit Trail</h4>
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  CREATED BY
                </span>
                <div className="rounded-lg border border-input bg-background px-3 py-1.5 text-xs font-medium text-foreground">
                  {createdByVal}
                </div>
              </div>
              <div className="space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  CREATED AT
                </span>
                <div className="rounded-lg border border-input bg-background px-3 py-1.5 text-xs font-medium text-foreground">
                  {createdAtVal || "—"}
                </div>
              </div>
              <div className="space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  UPDATED BY
                </span>
                <div className="rounded-lg border border-input bg-background px-3 py-1.5 text-xs font-medium text-foreground">
                  {updatedByVal}
                </div>
              </div>
              <div className="space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  UPDATED AT
                </span>
                <div className="rounded-lg border border-input bg-background px-3 py-1.5 text-xs font-medium text-foreground">
                  {updatedAtVal || "—"}
                </div>
              </div>
            </div>
          </div>
        ) : null}

        {/* Footer */}
        <div className="mt-6 flex items-center justify-end gap-2 border-t pt-4">
          <Button type="button" variant="outline" className="rounded-lg px-6 font-medium" onClick={onClose}>
            Close
          </Button>
          {onEdit ? (
            <Button
              type="button"
              className="rounded-lg px-5 font-semibold"
              onClick={() => {
                onClose();
                onEdit(data);
              }}
            >
              <Pencil className="h-4 w-4 mr-1.5" />
              Edit
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
