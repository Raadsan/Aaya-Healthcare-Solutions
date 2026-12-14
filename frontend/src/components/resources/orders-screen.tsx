"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { Loader2, Package, Plus, X } from "lucide-react";

import { apiErrorMessage } from "@/api/errors";
import { getData, getList, sendJson } from "@/api/http";
import type { PageMeta } from "@/api/types";
import { DataTable, PageHeading } from "@/components/data/data-table";
import { StatusBadge } from "@/components/data/status-badge";
import { paymentMethods, recordStatuses } from "@/components/data/types";
import { useAccess, useApp } from "@/components/shell/app-state";
import type { LiveOrder } from "@/components/shell/app-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { resolveImageUrl, when } from "@/lib/format";
import { useCustomerOptions, useOptions } from "@/components/resources/use-options";

type Address = {
  id?: number;
  street?: string | null;
  district?: string | null;
  city?: string | null;
};

type OrderItem = {
  productName?: string;
  quantity?: number;
  unitPrice?: number;
  lineTotal?: number;
};

type RequestPreview = {
  id?: number;
  status?: string | null;
  description?: string | null;
  imageUrl?: string | null;
  images?: string | string[] | null;
};

type OrderRow = LiveOrder & {
  source?: string | null;
  paymentMethod?: string | null;
  subtotal?: number;
  taxAmount?: number;
  discountAmount?: number;
  note?: string | null;
  customer?: { id?: number; name?: string | null; phone?: string | null; email?: string | null } | null;
  address?: Address | null;
  request?: RequestPreview | null;
  delivery?: {
    status?: string | null;
    recipientName?: string | null;
    recipientPhone?: string | null;
    deliveryAddress?: string | null;
    driver?: { user?: { fullName?: string | null; phone?: string | null } | null } | null;
  } | null;
  items?: OrderItem[];
  payments?: Array<{ amount?: number; responseMsg?: string; status?: string }>;
};

type Driver = {
  id: number;
  user?: { fullName?: string | null; phone?: string | null } | null;
};

type ReceiptData = {
  order: OrderRow;
  settings: {
    companyName: string;
    logoUrl?: string | null;
    vatNumber?: string;
    address?: string;
    phones?: Array<{ label?: string; number: string }>;
    footerMessage?: string;
    receiptEmail?: string;
  };
};

type RequestOption = RequestPreview & {
  id: number;
  customerId: number;
  customerName?: string;
  customer?: { name?: string | null } | null;
};


function formatAddress(address?: Address | null) {
  if (!address) return "";
  return [address.street, address.district, address.city].filter(Boolean).join(", ");
}

function dollars(value: number | null | undefined) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  }).format(Number(value || 0));
}

function statusLabel(value: string) {
  return recordStatuses.find((item) => item.value === value)?.label || value;
}

function StatusSelect({
  value,
  disabled,
  onPick,
}: {
  value: string;
  disabled?: boolean;
  onPick: (status: string) => void;
}) {
  return (
    <select
      className="h-8 w-full min-w-[120px] max-w-[160px] rounded-lg border border-input bg-background px-2 text-sm"
      value={value}
      disabled={disabled}
      onChange={(event) => {
        const next = event.target.value;
        event.target.value = value;
        if (next && next !== value) onPick(next);
      }}
    >
      {recordStatuses.map((status) => (
        <option key={status.value} value={status.value}>
          {status.label}
        </option>
      ))}
    </select>
  );
}

function parseRequestImages(request?: RequestPreview | null) {
  if (!request) return [];
  if (Array.isArray(request.images)) return request.images.filter(Boolean);
  if (typeof request.images === "string" && request.images.trim()) {
    try {
      const parsed = JSON.parse(request.images);
      if (Array.isArray(parsed)) return parsed.filter(Boolean);
    } catch {
      return [request.images];
    }
  }
  return request.imageUrl ? [request.imageUrl] : [];
}

function ReceiptCard({ data }: { data: ReceiptData }) {
  const order = data.order;
  const settings = data.settings;
  const created = order.createdAt ? new Date(order.createdAt) : new Date();
  const payLabel = paymentMethods.find((item) => item.value === order.paymentMethod)?.label || order.paymentMethod || "Cash";

  return (
    <div className="mx-auto w-full max-w-[320px] rounded-[28px] bg-white px-6 py-7 text-zinc-900 shadow-lg ring-1 ring-zinc-200">
      <div className="text-center">
        {settings.logoUrl ? (
          <img src={resolveImageUrl(settings.logoUrl)} alt="" className="mx-auto mb-3 max-h-16 w-auto max-w-[180px] object-contain" />
        ) : null}
        <p className="text-lg font-bold tracking-wide">{settings.companyName}</p>
        {settings.address ? <p className="mt-1 text-[11px] leading-4 text-zinc-500">{settings.address}</p> : null}
        {(settings.phones || []).filter((phone) => phone.number).map((phone) => (
          <p key={phone.number} className="text-[11px] text-zinc-500">
            {phone.label ? `${phone.label} ` : ""}
            {phone.number}
          </p>
        ))}
        {settings.vatNumber ? <p className="text-[11px] text-zinc-500">VAT {settings.vatNumber}</p> : null}
      </div>
      <p className="mt-5 text-center text-4xl font-extrabold tracking-tight">{order.orderNumber.replace(/^ORD-/, "")}</p>
      <div className="mt-4 grid grid-cols-2 gap-y-1 text-[11px] text-zinc-600">
        <span>Date</span>
        <span className="text-right">{created.toLocaleDateString()}</span>
        <span>Time</span>
        <span className="text-right">{created.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
        <span>Type</span>
        <span className="text-right">{payLabel}</span>
      </div>
      <div className="mt-3 border-t border-dashed border-zinc-300 pt-2 text-[10px] font-semibold tracking-wider text-zinc-500">
        <div className="grid grid-cols-[40px_1fr_70px_70px]">
          <span>QTY</span>
          <span>ITEM</span>
          <span className="text-right">U.PRICE</span>
          <span className="text-right">TOTAL</span>
        </div>
      </div>
      <div className="mt-1 space-y-1 border-b border-dashed border-zinc-300 pb-2">
        {(order.items || []).map((item, index) => (
          <div key={index} className="grid grid-cols-[40px_1fr_70px_70px] text-[12px]">
            <span>{item.quantity}x</span>
            <span className="truncate pr-1">{item.productName}</span>
            <span className="text-right">{dollars(item.unitPrice)}</span>
            <span className="text-right font-medium">{dollars(item.lineTotal)}</span>
          </div>
        ))}
      </div>
      <div className="mt-3 space-y-1 text-[12px]">
        <div className="flex justify-between">
          <span>Subtotal</span>
          <span>{dollars(order.subtotal)}</span>
        </div>
        {Number(order.discountAmount) > 0 ? (
          <div className="flex justify-between">
            <span>Discount</span>
            <span>-{dollars(order.discountAmount)}</span>
          </div>
        ) : null}
        <div className="flex justify-between">
          <span>VAT</span>
          <span>{dollars(order.taxAmount)}</span>
        </div>
        <div className="flex justify-between border-t border-zinc-200 pt-2 text-base font-bold">
          <span>Total</span>
          <span>{dollars(order.total)}</span>
        </div>
        <div className="flex justify-between text-zinc-600">
          <span>{payLabel}</span>
          <span>{dollars(order.total)}</span>
        </div>
      </div>
      {settings.footerMessage ? <p className="mt-6 text-center text-[11px] italic text-zinc-500">{settings.footerMessage}</p> : null}
      {settings.receiptEmail ? <p className="text-center text-[11px] text-zinc-500">{settings.receiptEmail}</p> : null}
    </div>
  );
}

export function OrdersScreen() {
  const access = useAccess("orders");
  const { search } = useApp();
  const customers = useCustomerOptions();
  const products = useOptions("/products", "name");
  const [tab, setTab] = useState("pending");
  const [rows, setRows] = useState<OrderRow[]>([]);
  const [meta, setMeta] = useState<PageMeta | null>(null);
  const [page, setPage] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [reload, setReload] = useState(0);
  const [viewing, setViewing] = useState<OrderRow | null>(null);
  const [receipt, setReceipt] = useState<ReceiptData | null>(null);
  const [viewLoading, setViewLoading] = useState(false);
  const [appliedSearch, setAppliedSearch] = useState(search);
  const [pendingId, setPendingId] = useState<number | null>(null);
  const [confirming, setConfirming] = useState<{ order: OrderRow; status: string } | null>(null);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [driverId, setDriverId] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [recipientPhone, setRecipientPhone] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [creating, setCreating] = useState(false);
  const [createPending, setCreatePending] = useState(false);
  const [source, setSource] = useState("other");
  const [customerId, setCustomerId] = useState("");
  const [requestId, setRequestId] = useState("");
  const [accepted, setAccepted] = useState<RequestOption[]>([]);
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [note, setNote] = useState("");
  const [amount, setAmount] = useState("");
  const [lines, setLines] = useState<Array<{ productId: string; quantity: string }>>([{ productId: "", quantity: "1" }]);

  if (search !== appliedSearch) {
    setAppliedSearch(search);
    setPage(1);
  }

  const counts = meta?.counts || {};

  useEffect(() => {
    let active = true;
    setLoading(true);
    getList<OrderRow>("/orders", {
      page,
      limit: 10,
      status: tab,
      search: appliedSearch || undefined,
    })
      .then((result) => {
        if (!active) return;
        setRows(result.rows);
        setMeta(result.meta);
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
  }, [appliedSearch, page, reload, tab]);

  useEffect(() => {
    function onOrder(event: Event) {
      const detail = (event as CustomEvent<{ type: string; order: OrderRow }>).detail;
      if (!detail?.order) return;
      setReload((value) => value + 1);
    }
    window.addEventListener("shop:order", onOrder);
    return () => window.removeEventListener("shop:order", onOrder);
  }, []);

  const acceptedOptions = useMemo(
    () =>
      accepted.map((item) => {
        const name = item.customerName || item.customer?.name || "Customer";
        const desc = String(item.description || `#${item.id}`).replace(/\s+/g, " ").trim();
        const short = desc.length > 40 ? `${desc.slice(0, 40)}…` : desc;
        return {
          value: String(item.id),
          label: `${name} · ${short}`,
          customerId: item.customerId,
        };
      }),
    [accepted],
  );
  const selectedRequest = accepted.find((item) => String(item.id) === requestId) || null;

  if (!access.canView) return <p className="text-sm text-muted-foreground">You do not have access to orders.</p>;

  async function openView(order: OrderRow) {
    setViewLoading(true);
    setError(null);
    setViewing(order);
    try {
      const data = await getData<ReceiptData>(`/orders/${order.id}/receipt`);
      setReceipt(data);
      setViewing(data.order);
    } catch (caught) {
      setError(apiErrorMessage(caught));
    } finally {
      setViewLoading(false);
    }
  }

  async function askStatus(order: OrderRow, status: string) {
    setError(null);
    setPendingId(order.id);
    if (status === "confirm") {
      try {
        const list = await getList<Driver>("/orders/delivery-drivers", { limit: 100 });
        setDrivers(list.rows);
        setDriverId(list.rows[0] ? String(list.rows[0].id) : "");
      } catch {
        setDrivers([]);
        setDriverId("");
      }
      setRecipientName(order.customer?.name || "");
      setRecipientPhone(order.customer?.phone || "");
      setDeliveryAddress(formatAddress(order.address));
      setPendingId(null);
      setConfirming({ order, status });
      return;
    }
    setPendingId(null);
    setConfirming({ order, status });
  }

  async function applyStatus() {
    if (!confirming) return;
    const { order, status } = confirming;
    setPendingId(order.id);
    setError(null);
    try {
      await sendJson<OrderRow>("put", `/orders/${order.id}/status`, {
        status,
        ...(status === "confirm"
          ? {
              driverId: driverId ? Number(driverId) : undefined,
              recipientName,
              recipientPhone,
              deliveryAddress,
            }
          : {}),
      });
      setConfirming(null);
      setViewing(null);
      setReceipt(null);
      setTab(status);
      setPage(1);
      setReload((value) => value + 1);
    } catch (caught) {
      setError(apiErrorMessage(caught));
    } finally {
      setPendingId(null);
    }
  }

  async function loadAcceptedRequests() {
    try {
      const result = await getList<RequestOption>("/customer-requests", { status: "accept", limit: 100 });
      setAccepted(result.rows);
    } catch {
      setAccepted([]);
    }
  }

  async function openCreate() {
    setCreating(true);
    setError(null);
    setSource("other");
    setCustomerId("");
    setRequestId("");
    setPaymentMethod("cash");
    setNote("");
    setAmount("");
    setLines([{ productId: "", quantity: "1" }]);
    await loadAcceptedRequests();
  }

  async function submitCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fromRequest = source === "customer_request";
    const items = fromRequest
      ? []
      : lines
          .filter((line) => line.productId)
          .map((line) => ({ productId: Number(line.productId), quantity: Number(line.quantity || 1) }));
    if (fromRequest && !requestId) {
      setError("Choose an accepted customer request.");
      return;
    }
    if (!fromRequest && (!customerId || !items.length)) {
      setError("Choose a customer and at least one product.");
      return;
    }
    setCreatePending(true);
    setError(null);
    try {
      await sendJson("post", "/orders/staff", {
        customerId: customerId ? Number(customerId) : undefined,
        source,
        requestId: fromRequest && requestId ? Number(requestId) : undefined,
        paymentMethod,
        amount: fromRequest && amount ? Number(amount) : undefined,
        note: note || undefined,
        items,
      });
      setCreating(false);
      setTab("pending");
      setReload((value) => value + 1);
    } catch (caught) {
      setError(apiErrorMessage(caught));
    } finally {
      setCreatePending(false);
    }
  }

  const tabLabel = recordStatuses.find((item) => item.value === tab)?.label || "Pending";

  return (
    <section>
      <PageHeading
        title="Orders Management"
        description="Filter by status. Open an order to see the receipt and move it forward."
        action={
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={() => setReload((value) => value + 1)} disabled={loading}>
              {loading ? <Loader2 className="animate-spin" /> : null}
              Refresh
            </Button>
            {access.canCreate ? (
              <Button type="button" onClick={openCreate}>
                <Plus />
                Create Order
              </Button>
            ) : null}
          </div>
        }
      />

      <div className="mb-4 flex flex-wrap gap-2">
        {recordStatuses.map((status) => {
          const active = tab === status.value;
          return (
            <button
              key={status.value}
              type="button"
              onClick={() => {
                setTab(status.value);
                setPage(1);
              }}
              className={`rounded-full px-3 py-1.5 text-sm font-medium ${
                active ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-muted/80"
              }`}
            >
              {status.label} ({counts[status.value] ?? 0})
            </button>
          );
        })}
      </div>

      {error ? <p className="mb-3 text-sm text-destructive">{error}</p> : null}

      <p className="mb-2 text-sm font-medium">
        {tabLabel} Orders {counts[tab] ?? 0}
      </p>

      {loading && rows.length === 0 ? (
        <div className="flex min-h-64 items-center justify-center rounded-2xl border bg-card">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : rows.length === 0 ? (
        <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border bg-card text-center">
          <Package className="h-10 w-10 text-muted-foreground/40" />
          <p className="mt-3 font-medium">No {tabLabel.toLowerCase()} orders</p>
          <p className="text-sm text-muted-foreground">New orders will appear here.</p>
        </div>
      ) : (
        <DataTable
          rows={rows}
          meta={meta}
          page={page}
          onPage={setPage}
          onView={openView}
          empty={`No ${tabLabel.toLowerCase()} orders`}
          columns={[
            { key: "number", header: "Order", render: (row) => row.orderNumber },
            { key: "customer", header: "Customer", render: (row) => row.customer?.name || "—" },
            { key: "date", header: "Date", render: (row) => when(row.createdAt) },
            {
              key: "status",
              header: "Status",
              render: (row) =>
                access.canUpdate ? (
                  <StatusSelect
                    value={row.status || tab}
                    disabled={pendingId === row.id}
                    onPick={(status) => askStatus(row, status)}
                  />
                ) : (
                  <span className="inline-flex rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold capitalize text-primary">
                    {statusLabel(row.status || tab)}
                  </span>
                ),
            },
            {
              key: "delivery",
              header: "Delivery",
              render: (row) => <StatusBadge value={row.status === "confirm" ? "delivered" : row.delivery?.status || "waiting"} />,
            },
            { key: "total", header: "Total", render: (row) => dollars(row.total) },
          ]}
        />
      )}

      {viewing ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4">
          <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-background p-5 shadow-2xl">
            <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold">Order {viewing.orderNumber}</h2>
                <p className="text-sm text-muted-foreground">
                  {viewing.customer?.name} {viewing.customer?.phone ? `· ${viewing.customer.phone}` : ""}
                </p>
              </div>
              <button type="button" className="rounded-lg p-1.5 hover:bg-muted" onClick={() => { setViewing(null); setReceipt(null); }} aria-label="Close">
                <X className="h-5 w-5" />
              </button>
            </div>
            {viewLoading ? (
              <div className="flex justify-center py-16">
                <Loader2 className="h-6 w-6 animate-spin" />
              </div>
            ) : (
              <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
                <div className="space-y-4">
                  {access.canUpdate ? (
                    <label className="grid max-w-[180px] gap-1.5 text-sm font-medium">
                      Status
                      <StatusSelect
                        value={viewing.status || ""}
                        disabled={pendingId === viewing.id}
                        onPick={(status) => askStatus(viewing, status)}
                      />
                    </label>
                  ) : (
                    <p className="text-sm">
                      Status: <span className="font-medium capitalize">{statusLabel(viewing.status || "")}</span>
                    </p>
                  )}
                  {viewing.source === "customer_request" && viewing.request ? (
                    <div className="rounded-xl border p-3">
                      <p className="mb-2 text-sm font-medium">Customer request</p>
                      <div className="mb-2 flex flex-wrap gap-2">
                        {parseRequestImages(viewing.request).map((src) => (
                          <img key={src} src={resolveImageUrl(src)} alt="" className="h-20 w-20 rounded-lg object-cover" />
                        ))}
                      </div>
                      <p className="text-sm text-muted-foreground">{viewing.request.description || "No description"}</p>
                    </div>
                  ) : null}
                  {viewing.note ? <p className="text-sm text-muted-foreground">{viewing.note}</p> : null}
                </div>
                {receipt ? <ReceiptCard data={receipt} /> : null}
              </div>
            )}
          </div>
        </div>
      ) : null}

      {confirming ? (
        <div className="fixed inset-0 z-[60] grid place-items-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl bg-background p-5 shadow-xl">
            <h2 className="text-lg font-semibold">Are you ready?</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Change order {confirming.order.orderNumber} to {statusLabel(confirming.status)}?
            </p>
            {confirming.status === "confirm" ? (
              <div className="mt-4 grid gap-3">
                <label className="grid gap-1.5 text-sm font-medium">
                  Delivery person
                  <select className="h-9 rounded-lg border border-input bg-transparent px-2" value={driverId} onChange={(event) => setDriverId(event.target.value)}>
                    {drivers.length === 0 ? <option value="">No delivery users</option> : null}
                    {drivers.map((driver) => (
                      <option key={driver.id} value={driver.id}>
                        {driver.user?.fullName || "Driver"} {driver.user?.phone ? `(${driver.user.phone})` : ""}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="grid gap-1.5 text-sm font-medium">
                  Full name
                  <Input value={recipientName} onChange={(event) => setRecipientName(event.target.value)} />
                </label>
                <label className="grid gap-1.5 text-sm font-medium">
                  Phone
                  <Input value={recipientPhone} onChange={(event) => setRecipientPhone(event.target.value)} />
                </label>
                <label className="grid gap-1.5 text-sm font-medium">
                  Address
                  <Input value={deliveryAddress} onChange={(event) => setDeliveryAddress(event.target.value)} />
                </label>
              </div>
            ) : null}
            <div className="mt-5 flex justify-end gap-2">
              <Button type="button" variant="outline" disabled={pendingId === confirming.order.id} onClick={() => setConfirming(null)}>
                No
              </Button>
              <Button type="button" onClick={applyStatus} disabled={pendingId === confirming.order.id || (confirming.status === "confirm" && drivers.length > 0 && !driverId)}>
                {pendingId === confirming.order.id ? <Loader2 className="animate-spin" /> : null}
                Yes
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {creating ? (
        <div className="fixed inset-0 z-50 grid place-items-center overflow-hidden bg-black/40 p-4">
          <form className="max-h-[92vh] w-full max-w-lg min-w-0 overflow-y-auto overflow-x-hidden rounded-xl bg-background p-5 shadow-xl" onSubmit={submitCreate}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Create Order</h2>
              <button type="button" onClick={() => setCreating(false)} aria-label="Close">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid min-w-0 gap-3">
              <label className="grid min-w-0 gap-1.5 text-sm font-medium">
                Source
                <select
                  className="h-9 w-full min-w-0 rounded-lg border border-input bg-transparent px-2"
                  value={source}
                  onChange={(event) => {
                    const value = event.target.value;
                    setSource(value);
                    setRequestId("");
                    setAmount("");
                    if (value === "customer_request") void loadAcceptedRequests();
                  }}
                >
                  <option value="other">Other</option>
                  <option value="customer_request">Customer request</option>
                </select>
              </label>
              {source === "customer_request" ? (
                <label className="grid min-w-0 gap-1.5 text-sm font-medium">
                  Accepted customer request
                  <select
                    className="h-9 w-full min-w-0 rounded-lg border border-input bg-transparent px-2"
                    required
                    value={requestId}
                    onChange={(event) => {
                      const value = event.target.value;
                      setRequestId(value);
                      const selected = acceptedOptions.find((item) => item.value === value);
                      if (selected) setCustomerId(String(selected.customerId));
                    }}
                  >
                    <option value="">Choose</option>
                    {acceptedOptions.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </label>
              ) : (
                <label className="grid min-w-0 gap-1.5 text-sm font-medium">
                  Customer
                  <select className="h-9 w-full min-w-0 rounded-lg border border-input bg-transparent px-2" required value={customerId} onChange={(event) => setCustomerId(event.target.value)}>
                    <option value="">Choose</option>
                    {customers.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <label className="grid min-w-0 gap-1.5 text-sm font-medium">
                Payment type
                <select className="h-9 w-full min-w-0 rounded-lg border border-input bg-transparent px-2" value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value)}>
                  {paymentMethods.map((method) => (
                    <option key={method.value} value={method.value}>
                      {method.label}
                    </option>
                  ))}
                </select>
              </label>
              {source === "customer_request" ? (
                selectedRequest ? (
                  <div className="min-w-0 overflow-hidden rounded-xl border p-3">
                    <p className="mb-2 text-sm font-medium">Request details</p>
                    <div className="mb-2 flex flex-wrap gap-2">
                      {parseRequestImages(selectedRequest).map((src) => (
                        <img key={src} src={resolveImageUrl(src)} alt="" className="h-24 w-24 max-w-full rounded-lg object-cover" />
                      ))}
                    </div>
                    <p className="break-words text-sm text-muted-foreground">{selectedRequest.description || "No description"}</p>
                    <label className="mt-3 grid min-w-0 gap-1.5 text-sm font-medium">
                      Amount
                      <Input type="number" min="0" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="0.00" />
                    </label>
                  </div>
                ) : (
                  <p className="break-words rounded-xl border border-dashed p-3 text-sm text-muted-foreground">Choose a request to read its images and description.</p>
                )
              ) : (
                <div className="grid gap-2">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium">Products</p>
                    <Button type="button" size="xs" variant="outline" onClick={() => setLines((current) => [...current, { productId: "", quantity: "1" }])}>
                      Add item
                    </Button>
                  </div>
                  {lines.map((line, index) => (
                    <div key={index} className="grid min-w-0 grid-cols-[minmax(0,1fr)_80px_auto] gap-2">
                      <select
                        className="h-9 w-full min-w-0 rounded-lg border border-input bg-transparent px-2 text-sm"
                        value={line.productId}
                        onChange={(event) => setLines((current) => current.map((item, i) => (i === index ? { ...item, productId: event.target.value } : item)))}
                      >
                        <option value="">Product</option>
                        {products.map((item) => (
                          <option key={item.value} value={item.value}>
                            {item.label}
                          </option>
                        ))}
                      </select>
                      <Input
                        type="number"
                        min="1"
                        value={line.quantity}
                        onChange={(event) => setLines((current) => current.map((item, i) => (i === index ? { ...item, quantity: event.target.value } : item)))}
                      />
                      <Button type="button" variant="ghost" onClick={() => setLines((current) => current.filter((_, i) => i !== index))}>
                        ×
                      </Button>
                    </div>
                  ))}
                </div>
              )}
              <label className="grid min-w-0 gap-1.5 text-sm font-medium">
                Note
                <Input value={note} onChange={(event) => setNote(event.target.value)} />
              </label>
            </div>
            <div className="mt-5 flex shrink-0 justify-end gap-2">
              <Button type="button" variant="outline" disabled={createPending} onClick={() => setCreating(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={createPending}>
                {createPending ? <Loader2 className="animate-spin" /> : null}
                Create
              </Button>
            </div>
          </form>
        </div>
      ) : null}
    </section>
  );
}
