"use client";

import { User, Users } from "lucide-react";

import { getList, sendJson } from "@/api/http";
import { ResourcePage } from "@/components/data/resource-page";
import { StatusBadge } from "@/components/data/status-badge";
import { asInput, requestStatuses, yesNo, type FormField } from "@/components/data/types";
import { resolveImageUrl, when } from "@/lib/format";
import { useCustomerOptions, useOptions } from "@/components/resources/use-options";

type Row = { id: number; [key: string]: unknown };

function text(row: Row, key: string) {
  const value = row[key];
  return value === null || value === undefined || value === "" ? "—" : String(value);
}

function productName(row: Row) {
  return String((row.product as { name?: string } | undefined)?.name ?? "—");
}

const windowFields = (products: FormField["options"]): FormField[] => [
  { name: "productId", label: "Product", type: "select", required: true, valueType: "number", options: products, createOnly: true },
  { name: "startAt", label: "Starts", type: "datetime", required: true },
  { name: "endAt", label: "Ends", type: "datetime", required: true },
  { name: "isActive", label: "Active", type: "select", valueType: "boolean", options: yesNo, defaultValue: "true" },
];

export function FeaturesScreen() {
  const products = useOptions("/products", "name");
  return (
    <ResourcePage<Row>
      title="Featured"
      menuKey="products"
      submenuKey="products-features"
      fields={windowFields(products)}
      columns={[
        { key: "product", header: "Product", render: productName },
        { key: "start", header: "Starts", render: (row) => when(String(row.startAt ?? "")) },
        { key: "end", header: "Ends", render: (row) => when(String(row.endAt ?? "")) },
        { key: "active", header: "Active", render: (row) => (row.isActive ? "Yes" : "No") },
      ]}
      load={(query) => getList("/product-features", { page: query.page, limit: 10 })}
      create={(values) => sendJson("post", "/product-features", values).then(() => undefined)}
      update={(row, values) => sendJson("put", `/product-features/${row.id}`, values).then(() => undefined)}
      remove={(row) => sendJson("delete", `/product-features/${row.id}`).then(() => undefined)}
    />
  );
}

export function DiscountsScreen() {
  const products = useOptions("/products", "name");
  const customers = useCustomerOptions();

  return (
    <ResourcePage<Row>
      title="Discounts"
      menuKey="products"
      submenuKey="products-discounts"
      fields={[
        {
          name: "productId",
          label: "Product",
          type: "select",
          required: true,
          valueType: "number",
          options: products,
          createOnly: true,
        },
        {
          name: "targetType",
          label: "Target Audience (All Users or Individual Customer)",
          type: "select",
          required: true,
          defaultValue: "all",
          options: [
            { label: "All Users (Dhammaan Macaamiisha)", value: "all" },
            { label: "Individual Customer (Qof Gaar ah)", value: "individual" },
          ],
        },
        {
          name: "customerId",
          label: "Select Customer (Dooro Macmiilka)",
          type: "searchable-select",
          valueType: "number",
          options: customers,
          dependsOn: { field: "targetType", value: "individual" },
          placeholder: "Search customer by name, phone or email...",
        },
        {
          name: "percent",
          label: "Discount Percent (%)",
          type: "number",
          required: true,
          placeholder: "e.g. 15",
        },
        { name: "startAt", label: "Starts At", type: "datetime", required: true },
        { name: "endAt", label: "Ends At", type: "datetime", required: true },
        {
          name: "isActive",
          label: "Active Status",
          type: "select",
          valueType: "boolean",
          options: yesNo,
          defaultValue: "true",
        },
      ]}
      toValues={(row) => ({
        productId: String(row.productId ?? ""),
        targetType: String(row.targetType ?? (row.customerId ? "individual" : "all")),
        customerId: String(row.customerId ?? ""),
        percent: String(row.percent ?? ""),
        startAt: asInput(row.startAt),
        endAt: asInput(row.endAt),
        isActive: row.isActive ? "true" : "false",
      })}
      columns={[
        { key: "product", header: "Product", render: productName },
        {
          key: "target",
          header: "Target Audience",
          render: (row) => {
            const isInd = row.targetType === "individual" || row.customerId;
            const customerObj = row.customer as { name?: string; phone?: string } | undefined;
            if (isInd) {
              return (
                <span className="inline-flex items-center gap-1 rounded-full bg-blue-500/10 px-2.5 py-0.5 text-xs font-semibold text-blue-600 dark:text-blue-400">
                  <User className="size-3" />
                  {customerObj?.name || `Customer #${row.customerId}`}
                </span>
              );
            }
            return (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                <Users className="size-3" />
                All Users
              </span>
            );
          },
        },
        {
          key: "percent",
          header: "Discount %",
          render: (row) => (
            <span className="font-bold text-emerald-600 dark:text-emerald-400">
              {text(row, "percent")}% OFF
            </span>
          ),
        },
        { key: "start", header: "Starts", render: (row) => when(String(row.startAt ?? "")) },
        { key: "end", header: "Ends", render: (row) => when(String(row.endAt ?? "")) },
        {
          key: "status",
          header: "Status",
          render: (row) => {
            const now = new Date();
            const starts = row.startAt ? new Date(String(row.startAt)) : null;
            const ends = row.endAt ? new Date(String(row.endAt)) : null;
            const isExpired = ends && ends < now;
            const isUpcoming = starts && starts > now;

            if (!row.isActive) {
              return <span className="rounded-full bg-rose-500/10 px-2 py-0.5 text-xs font-medium text-rose-600">Inactive</span>;
            }
            if (isExpired) {
              return <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-xs font-medium text-amber-600">Expired</span>;
            }
            if (isUpcoming) {
              return <span className="rounded-full bg-sky-500/10 px-2 py-0.5 text-xs font-medium text-sky-600">Upcoming</span>;
            }
            return <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-xs font-semibold text-emerald-600">Active</span>;
          },
        },
      ]}
      load={(query) => getList("/product-discounts", { page: query.page, limit: 10 })}
      create={(values) => sendJson("post", "/product-discounts", values).then(() => undefined)}
      update={(row, values) => sendJson("put", `/product-discounts/${row.id}`, values).then(() => undefined)}
      remove={(row) => sendJson("delete", `/product-discounts/${row.id}`).then(() => undefined)}
    />
  );
}

export function AdsScreen() {
  return (
    <ResourcePage<Row>
      title="Advertisements"
      menuKey="advertisements"
      fields={[
        { name: "title", label: "Title", type: "text", required: false },
        { name: "imageUrl", label: "Image", type: "image", required: true },
        { name: "url", label: "Link", type: "text" },
        { name: "startAt", label: "Starts", type: "datetime", required: true },
        { name: "endAt", label: "Ends", type: "datetime", required: true },
        { name: "isActive", label: "Active", type: "select", valueType: "boolean", options: yesNo, defaultValue: "true" },
      ]}
      columns={[
        {
          key: "image",
          header: "Image",
          render: (row) =>
            row.imageUrl ? (
              <img
                src={resolveImageUrl(String(row.imageUrl))}
                alt={String(row.title || "")}
                className="h-10 w-16 rounded object-cover ring-1 ring-border"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).style.display = "none";
                }}
              />
            ) : (
              "—"
            ),
        },
        { key: "title", header: "Title", render: (row) => text(row, "title") },
        { key: "start", header: "Starts", render: (row) => when(String(row.startAt ?? "")) },
        { key: "end", header: "Ends", render: (row) => when(String(row.endAt ?? "")) },
        { key: "active", header: "Active", render: (row) => (row.isActive ? "Yes" : "No") },
      ]}
      load={(query) => getList("/advertisements", { page: query.page, limit: 10 })}
      create={(values) => sendJson("post", "/advertisements", values).then(() => undefined)}
      update={(row, values) => sendJson("put", `/advertisements/${row.id}`, values).then(() => undefined)}
      remove={(row) => sendJson("delete", `/advertisements/${row.id}`).then(() => undefined)}
    />
  );
}

export function ReviewsScreen() {
  return (
    <ResourcePage<Row>
      title="Reviews"
      menuKey="reviews"
      fields={[{ name: "isApproved", label: "Approved", type: "select", required: true, valueType: "boolean", options: yesNo }]}
      columns={[
        { key: "product", header: "Product", render: productName },
        { key: "customer", header: "Customer", render: (row) => String((row.customer as { name?: string } | undefined)?.name ?? "—") },
        { key: "rating", header: "Rating", render: (row) => text(row, "rating") },
        { key: "comment", header: "Comment", render: (row) => text(row, "comment") },
        { key: "approved", header: "Approved", render: (row) => (row.isApproved ? "Yes" : "No") },
      ]}
      load={(query) => getList("/reviews", { page: query.page, limit: 10 })}
      update={(row, values) => sendJson("put", `/reviews/${row.id}/approval`, values).then(() => undefined)}
    />
  );
}

export function RequestsScreen() {
  return (
    <ResourcePage<Row>
      title="Customer Requests"
      description="Review photo requests. Accept so the customer can place an order, or reject with a reason."
      menuKey="requests"
      fields={[
        { name: "status", label: "Status", type: "select", required: true, options: requestStatuses },
        { name: "adminNote", label: "Reason (required when rejecting)", type: "textarea" },
      ]}
      columns={[
        { key: "customer", header: "Customer", render: (row) => String(row.customerName || (row.customer as { name?: string } | undefined)?.name || "—") },
        { key: "phone", header: "Phone", render: (row) => String(row.customerPhone || (row.customer as { phone?: string } | undefined)?.phone || "—") },
        {
          key: "photos",
          header: "Photos",
          render: (row) => {
            const images = Array.isArray(row.images) ? row.images : row.imageUrl ? [row.imageUrl] : [];
            return images.length ? `${images.length}` : "—";
          },
        },
        { key: "notes", header: "Description", render: (row) => text(row, "description") || text(row, "notes") },
        { key: "status", header: "Status", render: (row) => <StatusBadge value={String(row.status ?? "")} /> },
        { key: "date", header: "Created", render: (row) => when(String(row.createdAt ?? "")) },
      ]}
      load={(query) => getList("/customer-requests", { page: query.page, limit: 10, search: query.search || undefined })}
      update={(row, values) => sendJson("put", `/customer-requests/${row.id}`, values).then(() => undefined)}
    />
  );
}
