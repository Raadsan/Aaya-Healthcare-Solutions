"use client";

import { getList, sendJson } from "@/api/http";
import { ResourcePage } from "@/components/data/resource-page";
import { StatusBadge } from "@/components/data/status-badge";
import { recordStatuses, yesNo, type FormField } from "@/components/data/types";
import { money, resolveImageUrl, when } from "@/lib/format";
import { useOptions } from "@/components/resources/use-options";

type Row = { id: number; [key: string]: unknown };

function text(row: Row, key: string) {
  const value = row[key];
  return value === null || value === undefined || value === "" ? "—" : String(value);
}

export function UsersScreen() {
  const roles = useOptions("/roles", "name");
  const fields: FormField[] = [
    { name: "fullName", label: "Full name", type: "text", required: true },
    { name: "email", label: "Email", type: "email", required: true },
    { name: "password", label: "Password", type: "password", required: true, createOnly: true },
    { name: "phone", label: "Phone", type: "text" },
    { name: "roleId", label: "Role", type: "select", required: true, valueType: "number", options: roles },
    { name: "isActive", label: "Active", type: "select", valueType: "boolean", options: yesNo, defaultValue: "true" },
    { name: "isVerified", label: "Verified", type: "select", valueType: "boolean", options: yesNo, defaultValue: "true" },
  ];
  return (
    <ResourcePage<Row>
      title="Users"
      menuKey="config"
      submenuKey="users"
      fields={fields}
      columns={[
        { key: "name", header: "Name", render: (row) => text(row, "fullName") },
        { key: "email", header: "Email", render: (row) => text(row, "email") },
        { key: "role", header: "Role", render: (row) => String((row.role as { name?: string } | undefined)?.name ?? "—") },
        { key: "active", header: "Active", render: (row) => (row.isActive ? "Yes" : "No") },
      ]}
      load={(query) => getList("/users", { page: query.page, limit: 10, search: query.search || undefined })}
      create={(values) => sendJson("post", "/users", values).then(() => undefined)}
      update={(row, values) => sendJson("put", `/users/${row.id}`, values).then(() => undefined)}
      remove={(row) => sendJson("delete", `/users/${row.id}`).then(() => undefined)}
    />
  );
}

export function RolesScreen() {
  return (
    <ResourcePage<Row>
      title="Roles"
      menuKey="config"
      submenuKey="roles"
      fields={[
        { name: "name", label: "Name", type: "text", required: true },
        { name: "description", label: "Description", type: "textarea" },
        { name: "isActive", label: "Active", type: "select", valueType: "boolean", options: yesNo, defaultValue: "true" },
      ]}
      columns={[
        { key: "name", header: "Name", render: (row) => text(row, "name") },
        { key: "description", header: "Description", render: (row) => text(row, "description") },
        { key: "active", header: "Active", render: (row) => (row.isActive ? "Yes" : "No") },
      ]}
      load={(query) => getList("/roles", { page: query.page, limit: 10, search: query.search || undefined })}
      create={(values) => sendJson("post", "/roles", values).then(() => undefined)}
      update={(row, values) => sendJson("put", `/roles/${row.id}`, values).then(() => undefined)}
      remove={(row) => sendJson("delete", `/roles/${row.id}`).then(() => undefined)}
    />
  );
}

export function ProductsScreen() {
  const categories = useOptions("/categories", "name");
  return (
    <ResourcePage<Row>
      title="Products"
      menuKey="products"
      fields={[
        { name: "name", label: "Name", type: "text", required: true },
        { name: "slug", label: "Slug", type: "text", required: true },
        { name: "imageUrl", label: "Product images & gallery", type: "gallery" },
        { name: "categoryId", label: "Category", type: "select", required: true, valueType: "number", options: categories },
        { name: "price", label: "Price", type: "number", required: true },
        { name: "brand", label: "Brand", type: "text" },
        { name: "shortDescription", label: "Short description", type: "textarea" },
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
                alt={String(row.name || "")}
                className="h-10 w-10 rounded object-cover ring-1 ring-border"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).style.display = "none";
                }}
              />
            ) : (
              "—"
            ),
        },
        { key: "name", header: "Name", render: (row) => text(row, "name") },
        { key: "price", header: "Price", render: (row) => money(Number(row.price)) },
        { key: "stock", header: "Warehouse", render: (row) => text(row, "warehouseStock") },
        { key: "category", header: "Category", render: (row) => String((row.category as { name?: string } | undefined)?.name ?? "—") },
        { key: "active", header: "Active", render: (row) => (row.isActive ? "Yes" : "No") },
      ]}
      load={(query) => getList("/products", { page: query.page, limit: 10, search: query.search || undefined })}
      create={(values) => sendJson("post", "/products", values).then(() => undefined)}
      update={(row, values) => sendJson("put", `/products/${row.id}`, values).then(() => undefined)}
      remove={(row) => sendJson("delete", `/products/${row.id}`).then(() => undefined)}
    />
  );
}

export function CustomersScreen() {
  return (
    <ResourcePage<Row>
      title="Customers"
      menuKey="config"
      submenuKey="customers"
      fields={[
        { name: "name", label: "Name", type: "text", required: true },
        { name: "email", label: "Email", type: "email" },
        { name: "phone", label: "Phone", type: "text" },
        { name: "city", label: "City", type: "text" },
        { name: "country", label: "Country", type: "text" },
        { name: "isActive", label: "Active", type: "select", valueType: "boolean", options: yesNo, defaultValue: "true" },
      ]}
      columns={[
        { key: "code", header: "Code", render: (row) => text(row, "customerCode") },
        { key: "name", header: "Name", render: (row) => text(row, "name") },
        { key: "email", header: "Email", render: (row) => text(row, "email") },
        { key: "phone", header: "Phone", render: (row) => text(row, "phone") },
        { key: "city", header: "City", render: (row) => text(row, "city") },
      ]}
      load={(query) => getList("/customers", { page: query.page, limit: 10, search: query.search || undefined })}
      create={(values) => sendJson("post", "/customers", values).then(() => undefined)}
      update={(row, values) => sendJson("put", `/customers/${row.id}`, values).then(() => undefined)}
      remove={(row) => sendJson("delete", `/customers/${row.id}`).then(() => undefined)}
    />
  );
}

export function DriversScreen() {
  const users = useOptions("/users", "fullName");
  return (
    <ResourcePage<Row>
      title="Deliveries"
      description="Drivers"
      menuKey="deliveries"
      fields={[
        { name: "userId", label: "User", type: "select", required: true, valueType: "number", options: users, createOnly: true },
        { name: "vehicleType", label: "Vehicle", type: "text", required: true },
        { name: "plateNumber", label: "Plate", type: "text" },
        { name: "city", label: "City", type: "text" },
        { name: "isAvailable", label: "Available", type: "select", valueType: "boolean", options: yesNo, defaultValue: "true" },
        {
          name: "status",
          label: "Status",
          type: "select",
          defaultValue: "active",
          options: [
            { label: "Active", value: "active" },
            { label: "Inactive", value: "inactive" },
          ],
        },
      ]}
      columns={[
        { key: "driver", header: "Driver", render: (row) => String((row.user as { fullName?: string } | undefined)?.fullName ?? "—") },
        { key: "vehicle", header: "Vehicle", render: (row) => text(row, "vehicleType") },
        { key: "plate", header: "Plate", render: (row) => text(row, "plateNumber") },
        { key: "city", header: "City", render: (row) => text(row, "city") },
        { key: "status", header: "Status", render: (row) => <StatusBadge value={String(row.status ?? "")} /> },
      ]}
      load={(query) => getList("/deliveries", { page: query.page, limit: 10, search: query.search || undefined })}
      create={(values) => sendJson("post", "/deliveries", values).then(() => undefined)}
      update={(row, values) => sendJson("put", `/deliveries/${row.id}`, values).then(() => undefined)}
      remove={(row) => sendJson("delete", `/deliveries/${row.id}`).then(() => undefined)}
    />
  );
}

export function AssignmentsScreen() {
  const drivers = useOptions("/deliveries", "plateNumber");
  return (
    <ResourcePage<Row>
      title="Assignments"
      menuKey="deliveries"
      submenuKey="deliveries-assignments"
      fields={[
        { name: "orderId", label: "Order id", type: "number", required: true, createOnly: true },
        { name: "driverId", label: "Driver", type: "select", required: true, valueType: "number", options: drivers, createOnly: true },
        { name: "notes", label: "Notes", type: "textarea" },
        { name: "status", label: "Status", type: "select", options: [
          { label: "Assigned", value: "assigned" },
          { label: "Picked up", value: "picked_up" },
          { label: "On the way", value: "on_the_way" },
          { label: "Delivered", value: "delivered" },
          { label: "Failed", value: "failed" },
        ] },
      ]}
      columns={[
        { key: "order", header: "Order", render: (row) => String((row.order as { orderNumber?: string } | undefined)?.orderNumber ?? "—") },
        { key: "customer", header: "Customer", render: (row) => String(((row.order as { customer?: { name?: string } } | undefined)?.customer?.name) ?? "—") },
        { key: "driver", header: "Driver", render: (row) => String(((row.driver as { user?: { fullName?: string } } | undefined)?.user?.fullName) ?? "—") },
        { key: "status", header: "Status", render: (row) => <StatusBadge value={String(row.status ?? "")} /> },
        { key: "date", header: "Assigned", render: (row) => when(String(row.assignedAt ?? "")) },
      ]}
      load={(query) => getList("/deliveries/assignments", { page: query.page, limit: 10, search: query.search || undefined })}
      create={(values) => sendJson("post", "/deliveries/assignments", values).then(() => undefined)}
      update={(row, values) => sendJson("put", `/deliveries/assignments/${row.id}/status`, { status: values.status, notes: values.notes }).then(() => undefined)}
    />
  );
}

export { recordStatuses };
