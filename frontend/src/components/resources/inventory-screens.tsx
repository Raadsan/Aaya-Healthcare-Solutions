"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";

import { apiErrorMessage } from "@/api/errors";
import { getData, getList, sendJson } from "@/api/http";
import { ResourcePage } from "@/components/data/resource-page";
import { yesNo, type FormField } from "@/components/data/types";
import { useOptions } from "@/components/resources/use-options";
import { Button } from "@/components/ui/button";
import { when } from "@/lib/format";

type Row = { id: number; [key: string]: unknown };

const MOVEMENT_LABELS: Record<string, string> = {
  OPENING: "Opening",
  RECEIPT: "Purchase IN",
  SALE: "Sale OUT",
  CUSTOMER_RETURN: "Customer return",
  SUPPLIER_RETURN: "Supplier return",
  TRANSFER_IN: "Transfer IN",
  TRANSFER_OUT: "Transfer OUT",
  ADJUSTMENT: "Adjustment",
  VALUE_ADJUSTMENT: "Value adjustment",
};

function text(row: Row, key: string) {
  const value = row[key];
  return value === null || value === undefined || value === "" ? "—" : String(value);
}

function qty(value: unknown) {
  const amount = Number(value ?? 0);
  return Number.isNaN(amount) ? "—" : amount.toLocaleString();
}

function nestedName(value: unknown) {
  if (!value || typeof value !== "object") return "—";
  const name = (value as { name?: unknown }).name;
  return name ? String(name) : "—";
}

function documentNumber(row: Row) {
  const document = row.document as { number?: string } | undefined;
  return document?.number ?? "—";
}

function movementLabel(value: unknown) {
  const key = String(value || "");
  return MOVEMENT_LABELS[key] || key || "—";
}

function signedQty(value: unknown) {
  const amount = Number(value ?? 0);
  if (Number.isNaN(amount)) return "—";
  const formatted = amount.toLocaleString();
  return amount > 0 ? `+${formatted}` : formatted;
}

export function WarehousesScreen() {
  const fields: FormField[] = [
    { name: "code", label: "Code", type: "text", required: true },
    { name: "name", label: "Name", type: "text", required: true },
    { name: "isSellable", label: "Sellable (shop stock)", type: "select", valueType: "boolean", options: yesNo, defaultValue: "true" },
    { name: "isTransit", label: "Transit (in-transit only)", type: "select", valueType: "boolean", options: yesNo, defaultValue: "false" },
    { name: "isActive", label: "Active", type: "select", valueType: "boolean", options: yesNo, defaultValue: "true" },
  ];

  return (
    <ResourcePage<Row>
      title="Warehouses"
      description="Sellable = stock customers can buy from. Transit = Yes only for goods moving between warehouses, not a shop location."
      menuKey="inventory"
      submenuKey="inventory-warehouses"
      fields={fields}
      columns={[
        { key: "code", header: "Code", render: (row) => text(row, "code") },
        { key: "name", header: "Name", render: (row) => text(row, "name") },
        { key: "sellable", header: "Sellable", render: (row) => (row.isSellable ? "Yes" : "No") },
        { key: "transit", header: "Transit", render: (row) => (row.isTransit ? "Yes" : "No") },
        { key: "active", header: "Active", render: (row) => (row.isActive ? "Yes" : "No") },
      ]}
      load={(query) => getList("/inventory/warehouses", { search: query.search || undefined })}
      create={(values) => sendJson("post", "/inventory/warehouses", values).then(() => undefined)}
      update={(row, values) => sendJson("put", `/inventory/warehouses/${row.id}`, values).then(() => undefined)}
      remove={(row) => sendJson("delete", `/inventory/warehouses/${row.id}`).then(() => undefined)}
    />
  );
}

export function StockScreen() {
  const warehouses = useOptions("/inventory/warehouses", "name");
  const products = useOptions("/products", "name");
  const fields: FormField[] = [
    { name: "warehouseId", label: "Warehouse", type: "select", required: true, valueType: "number", options: warehouses },
    { name: "productId", label: "Product", type: "select", required: true, valueType: "number", options: products },
    { name: "quantityDelta", label: "Quantity to add", type: "number", required: true, valueType: "number" },
    { name: "reason", label: "Reason", type: "text", required: true, defaultValue: "Receive stock" },
  ];

  return (
    <ResourcePage<Row>
      title="Stock"
      description="Current on-hand by warehouse and product. Creating a product does not put it in a warehouse. Use Create here (or Adjustments) to receive stock."
      menuKey="inventory"
      submenuKey="inventory-stock"
      fields={fields}
      columns={[
        { key: "warehouse", header: "Warehouse", render: (row) => nestedName(row.warehouse) },
        { key: "product", header: "Product", render: (row) => nestedName(row.product) },
        { key: "onHand", header: "On hand", render: (row) => qty(row.quantityOnHand) },
        { key: "reserved", header: "Reserved", render: (row) => qty(row.quantityReserved) },
        {
          key: "available",
          header: "Available",
          render: (row) => qty(Number(row.quantityOnHand || 0) - Number(row.quantityReserved || 0)),
        },
        { key: "value", header: "Value", render: (row) => qty(row.valueBase) },
      ]}
      load={(query) => getList("/inventory/stock", { page: query.page, limit: 10, search: query.search || undefined })}
      create={(values) =>
        sendJson("post", "/inventory/adjustments", {
          warehouseId: values.warehouseId,
          productId: values.productId,
          quantityDelta: values.quantityDelta,
          reason: values.reason || "Receive stock",
        }).then(() => undefined)
      }
    />
  );
}

export function LotsScreen() {
  const products = useOptions("/products", "name");
  const fields: FormField[] = [
    { name: "productId", label: "Product", type: "select", required: true, valueType: "number", options: products },
    { name: "lotNumber", label: "Lot number", type: "text", required: true },
    { name: "manufacturedAt", label: "Manufactured", type: "datetime" },
    { name: "expiresAt", label: "Expires", type: "datetime" },
  ];

  return (
    <ResourcePage<Row>
      title="Lots"
      description="Batch and expiry tracking for products."
      menuKey="inventory"
      submenuKey="inventory-lots"
      fields={fields}
      columns={[
        { key: "lot", header: "Lot", render: (row) => text(row, "lotNumber") },
        { key: "product", header: "Product", render: (row) => nestedName(row.product) },
        { key: "expires", header: "Expires", render: (row) => text(row, "expiresAt") },
      ]}
      load={(query) => getList("/inventory/lots", { search: query.search || undefined })}
      create={(values) => sendJson("post", "/inventory/lots", values).then(() => undefined)}
    />
  );
}

export function AdjustmentsScreen() {
  const warehouses = useOptions("/inventory/warehouses", "name");
  const products = useOptions("/products", "name");
  const fields: FormField[] = [
    { name: "warehouseId", label: "Warehouse", type: "select", required: true, valueType: "number", options: warehouses },
    { name: "productId", label: "Product", type: "select", required: true, valueType: "number", options: products },
    { name: "quantityDelta", label: "Quantity change", type: "number", required: true, valueType: "number" },
    { name: "reason", label: "Reason", type: "text", required: true },
    { name: "notes", label: "Notes", type: "textarea" },
  ];

  return (
    <ResourcePage<Row>
      title="Adjustments"
      description="Increase or decrease stock. Use a negative quantity to reduce on-hand."
      menuKey="inventory"
      submenuKey="inventory-adjustments"
      fields={fields}
      columns={[
        { key: "number", header: "Document", render: documentNumber },
        { key: "warehouse", header: "Warehouse", render: (row) => nestedName(row.warehouse) },
        { key: "reason", header: "Reason", render: (row) => text(row, "reason") },
        {
          key: "lines",
          header: "Lines",
          render: (row) => String((row.stockAdjustmentLine_adjustment as unknown[] | undefined)?.length ?? 0),
        },
      ]}
      load={(query) => getList("/inventory/adjustments", { page: query.page, limit: 10 })}
      create={(values) => sendJson("post", "/inventory/adjustments", values).then(() => undefined)}
    />
  );
}

export function TransfersScreen() {
  const warehouses = useOptions("/inventory/warehouses", "name");
  const fields: FormField[] = [
    { name: "sourceWarehouseId", label: "From warehouse", type: "select", required: true, valueType: "number", options: warehouses },
    { name: "destinationWarehouseId", label: "To warehouse", type: "select", required: true, valueType: "number", options: warehouses },
    {
      name: "productId",
      label: "Product",
      type: "select",
      required: true,
      valueType: "number",
      optionsDependsOn: "sourceWarehouseId",
      emptyOptionLabel: "Select warehouse first",
      loadOptions: async (warehouseId) => {
        if (!warehouseId) return [];
        const result = await getList<{ id: number; name: string; available: number }>(
          `/inventory/warehouses/${warehouseId}/products`,
        );
        return result.rows.map((row) => ({
          value: String(row.id),
          label: `${row.name} (${row.available} in stock)`,
        }));
      },
    },
    { name: "quantity", label: "Quantity", type: "number", required: true, valueType: "number" },
    { name: "notes", label: "Notes", type: "textarea" },
  ];

  return (
    <ResourcePage<Row>
      title="Transfers"
      description="Move stock between warehouses. The product must already have on-hand quantity in the From warehouse."
      menuKey="inventory"
      submenuKey="inventory-transfers"
      fields={fields}
      columns={[
        { key: "number", header: "Document", render: documentNumber },
        { key: "from", header: "From", render: (row) => nestedName(row.sourceWarehouse) },
        { key: "to", header: "To", render: (row) => nestedName(row.destinationWarehouse) },
        {
          key: "lines",
          header: "Lines",
          render: (row) => String((row.stockTransferLine_transfer as unknown[] | undefined)?.length ?? 0),
        },
      ]}
      load={(query) => getList("/inventory/transfers", { page: query.page, limit: 10 })}
      create={(values) => sendJson("post", "/inventory/transfers", values).then(() => undefined)}
    />
  );
}

function countLines(row: Row) {
  return (row.stockCountLine_count as Array<{
    product?: { name?: string };
    expectedQuantity?: unknown;
    countedQuantity?: unknown;
  }> | undefined) ?? [];
}

export function CountsScreen() {
  const warehouses = useOptions("/inventory/warehouses", "name");
  const products = useOptions("/products", "name");
  const fields: FormField[] = [
    { name: "warehouseId", label: "Warehouse", type: "select", required: true, valueType: "number", options: warehouses },
    { name: "productId", label: "Product", type: "select", required: true, valueType: "number", options: products },
    { name: "countedQuantity", label: "Physical count", type: "number", required: true, valueType: "number" },
    { name: "notes", label: "Notes", type: "textarea" },
  ];

  return (
    <ResourcePage<Row>
      title="Stock counts"
      description="Count what is physically in the warehouse. If it differs from the system, stock is adjusted to match."
      menuKey="inventory"
      submenuKey="inventory-counts"
      fields={fields}
      columns={[
        { key: "number", header: "Document", render: documentNumber },
        { key: "warehouse", header: "Warehouse", render: (row) => nestedName(row.warehouse) },
        {
          key: "product",
          header: "Product",
          render: (row) => countLines(row)[0]?.product?.name || "—",
        },
        {
          key: "system",
          header: "System",
          render: (row) => qty(countLines(row)[0]?.expectedQuantity),
        },
        {
          key: "counted",
          header: "Counted",
          render: (row) => qty(countLines(row)[0]?.countedQuantity),
        },
        {
          key: "difference",
          header: "Difference",
          render: (row) => {
            const line = countLines(row)[0];
            if (!line) return "—";
            return signedQty(Number(line.countedQuantity || 0) - Number(line.expectedQuantity || 0));
          },
        },
        { key: "snapshot", header: "When", render: (row) => when(row.snapshotAt ? String(row.snapshotAt) : "") },
      ]}
      load={(query) => getList("/inventory/counts", { page: query.page, limit: 10 })}
      create={(values) => sendJson("post", "/inventory/counts", values).then(() => undefined)}
    />
  );
}

export function MovementsScreen() {
  return (
    <ResourcePage<Row>
      title="Stock movements"
      description="Audit history of every stock change: purchase IN, sale OUT, return, adjustment, and transfer."
      menuKey="inventory"
      submenuKey="inventory-movements"
      fields={[]}
      columns={[
        { key: "occurredAt", header: "When", render: (row) => when(text(row, "occurredAt") === "—" ? "" : String(row.occurredAt)) },
        { key: "type", header: "Type", render: (row) => movementLabel(row.type) },
        { key: "warehouse", header: "Warehouse", render: (row) => nestedName(row.warehouse) },
        { key: "product", header: "Product", render: (row) => nestedName(row.product) },
        { key: "qty", header: "Qty", render: (row) => signedQty(row.quantityDelta) },
        { key: "document", header: "Document", render: documentNumber },
        {
          key: "serials",
          header: "Serials",
          render: (row) => {
            const links = (row.stockMovementSerial_movement as Array<{ serial?: { serialNumber?: string } }> | undefined) ?? [];
            const numbers = links.map((item) => item.serial?.serialNumber).filter(Boolean);
            return numbers.length ? numbers.join(", ") : "—";
          },
        },
      ]}
      load={(query) => getList("/inventory/movements", { page: query.page, limit: 10 })}
    />
  );
}

export function ReservationsScreen() {
  return (
    <ResourcePage<Row>
      title="Reservations"
      description="Stock held for orders. A reservation does not add stock; it holds existing on-hand until the order is consumed, released, or expired."
      menuKey="inventory"
      submenuKey="inventory-reservations"
      fields={[]}
      columns={[
        { key: "status", header: "Status", render: (row) => text(row, "status") },
        {
          key: "order",
          header: "Order",
          render: (row) => {
            const line = row.orderLine as { order?: { orderNumber?: string } } | undefined;
            return line?.order?.orderNumber || "—";
          },
        },
        {
          key: "product",
          header: "Product",
          render: (row) => {
            const line = row.orderLine as { product?: { name?: string }; productName?: string } | undefined;
            return line?.product?.name || line?.productName || "—";
          },
        },
        { key: "warehouse", header: "Warehouse", render: (row) => nestedName(row.warehouse) },
        { key: "qty", header: "Qty", render: (row) => qty(row.baseQuantity) },
        { key: "expires", header: "Expires", render: (row) => when(row.expiresAt ? String(row.expiresAt) : "") },
      ]}
      load={(query) => getList("/inventory/reservations", { page: query.page, limit: 10, search: query.search || undefined })}
    />
  );
}

export function ReorderScreen() {
  const warehouses = useOptions("/inventory/warehouses", "name");
  const products = useOptions("/products", "name");
  const [lowOnly, setLowOnly] = useState(false);
  const fields: FormField[] = [
    { name: "warehouseId", label: "Warehouse", type: "select", required: true, valueType: "number", options: warehouses },
    { name: "productId", label: "Product", type: "select", required: true, valueType: "number", options: products },
    { name: "minimumQuantity", label: "Low at", type: "number", required: true, valueType: "number" },
    { name: "reorderQuantity", label: "Reorder quantity", type: "number", required: true, valueType: "number" },
  ];

  return (
    <ResourcePage<Row>
      title="Low stock"
      description="Enter the number that means low. If you set 20, status becomes 20 low when available is 20 or less."
      menuKey="inventory"
      submenuKey="inventory-reorder"
      fields={fields}
      reloadKey={lowOnly ? "low" : "all"}
      toolbar={
        <Button type="button" variant={lowOnly ? "default" : "outline"} onClick={() => setLowOnly((value) => !value)}>
          {lowOnly ? "Showing low stock" : "Low stock only"}
        </Button>
      }
      columns={[
        { key: "warehouse", header: "Warehouse", render: (row) => nestedName(row.warehouse) },
        { key: "product", header: "Product", render: (row) => nestedName(row.product) },
        { key: "onHand", header: "On hand", render: (row) => qty(row.quantityOnHand) },
        { key: "available", header: "Available", render: (row) => qty(row.available) },
        { key: "minimum", header: "Low at", render: (row) => qty(row.minimumQuantity) },
        { key: "reorder", header: "Reorder qty", render: (row) => qty(row.reorderQuantity) },
        {
          key: "status",
          header: "Status",
          render: (row) => (row.isLow ? `${qty(row.minimumQuantity)} low` : "OK"),
        },
      ]}
      load={(query) =>
        getList("/inventory/reorder", {
          page: query.page,
          limit: 10,
          lowOnly: lowOnly ? "true" : undefined,
        })
      }
      create={(values) => sendJson("post", "/inventory/reorder", values).then(() => undefined)}
      remove={(row) => sendJson("delete", `/inventory/reorder/${row.id}`).then(() => undefined)}
    />
  );
}

function SerialHistoryDialog({ row, onClose }: { row: Row; onClose: () => void }) {
  const [detail, setDetail] = useState<Row | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getData<Row>(`/inventory/serials/${row.id}`)
      .then((data) => setDetail(data ?? null))
      .catch((caught) => setError(apiErrorMessage(caught)));
  }, [row.id]);

  const movements =
    (detail?.stockMovementSerial_serial as Array<{
      id: number;
      movement?: {
        type?: string;
        occurredAt?: string;
        quantityDelta?: unknown;
        warehouse?: { name?: string };
        document?: { number?: string };
      };
    }> | undefined) ?? [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-2xl overflow-auto rounded-2xl border bg-background p-5 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">{String(detail?.serialNumber || row.serialNumber)}</h2>
            <p className="text-sm text-muted-foreground">{nestedName(detail?.product || row.product)}</p>
          </div>
          <Button type="button" variant="ghost" size="icon" onClick={onClose}>
            <X />
          </Button>
        </div>
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        {!detail && !error ? <p className="text-sm text-muted-foreground">Loading history...</p> : null}
        {detail ? (
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Movement history</p>
            {movements.length === 0 ? (
              <p className="text-sm text-muted-foreground">No movements yet for this serial.</p>
            ) : (
              movements.map((item) => (
                <div key={item.id} className="rounded-lg border px-3 py-2 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium">{movementLabel(item.movement?.type)}</span>
                    <span className="text-muted-foreground">{when(item.movement?.occurredAt)}</span>
                  </div>
                  <p className="text-muted-foreground">
                    {item.movement?.warehouse?.name || "—"} · {signedQty(item.movement?.quantityDelta)} ·{" "}
                    {item.movement?.document?.number || "—"}
                  </p>
                </div>
              ))
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function SerialsScreen() {
  const products = useOptions("/products", "name");
  const fields: FormField[] = [
    { name: "productId", label: "Product", type: "select", required: true, valueType: "number", options: products },
    { name: "serialNumber", label: "Serial number", type: "text", required: true },
  ];

  return (
    <ResourcePage<Row>
      title="Serials"
      description="Track a serial number, the product it belongs to, and its stock movement history."
      menuKey="inventory"
      submenuKey="inventory-serials"
      fields={fields}
      columns={[
        { key: "serial", header: "Serial", render: (row) => text(row, "serialNumber") },
        { key: "product", header: "Product", render: (row) => nestedName(row.product) },
        {
          key: "movements",
          header: "Movements",
          render: (row) => {
            const count = (row._count as { stockMovementSerial_serial?: number } | undefined)?.stockMovementSerial_serial;
            return String(count ?? 0);
          },
        },
      ]}
      load={(query) =>
        getList("/inventory/serials", { page: query.page, limit: 10, search: query.search || undefined })
      }
      create={(values) => sendJson("post", "/inventory/serials", values).then(() => undefined)}
      renderView={(row, onClose) => <SerialHistoryDialog row={row} onClose={onClose} />}
    />
  );
}
