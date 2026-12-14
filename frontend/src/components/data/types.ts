import type { ReactNode } from "react";

export type FieldOption = { label: string; value: string };

export type FormField = {
  name: string;
  label: string;
  type: "text" | "email" | "password" | "number" | "textarea" | "select" | "datetime" | "image" | "gallery" | "searchable-select" | "icon";
  required?: boolean;
  createOnly?: boolean;
  valueType?: "text" | "number" | "boolean";
  defaultValue?: string;
  placeholder?: string;
  options?: FieldOption[];
  dependsOn?: { field: string; value: string };
  optionsDependsOn?: string;
  loadOptions?: (parentValue: string) => Promise<FieldOption[]> | FieldOption[];
  emptyOptionLabel?: string;
};

export type Column<T> = {
  key: string;
  header: string;
  className?: string;
  render: (row: T) => ReactNode;
};

export const yesNo: FieldOption[] = [
  { label: "Yes", value: "true" },
  { label: "No", value: "false" },
];

export const recordStatuses: FieldOption[] = [
  { label: "Pending", value: "pending" },
  { label: "Process", value: "process" },
  { label: "Confirm", value: "confirm" },
  { label: "Reject", value: "reject" },
  { label: "Return", value: "return" },
];

export const requestStatuses: FieldOption[] = [
  { label: "Pending", value: "pending" },
  { label: "Reviewing", value: "reviewing" },
  { label: "Accept", value: "accept" },
  { label: "Reject", value: "reject" },
];

export const paymentMethods: FieldOption[] = [
  { label: "Cash", value: "cash" },
  { label: "Hormuud", value: "evc" },
  { label: "Somtel", value: "somtel" },
  { label: "Somnet", value: "somnet" },
  { label: "Other", value: "other" },
];

export function asInput(value: unknown) {
  if (value === null || value === undefined) return "";
  if (typeof value === "boolean") return value ? "true" : "false";
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}T/.test(value)) {
    const date = new Date(value);
    if (!Number.isNaN(date.getTime())) {
      const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
      return local.toISOString().slice(0, 16);
    }
  }
  return String(value);
}

export function castFields(fields: FormField[], raw: Record<string, string>, mode: "create" | "edit") {
  const body: Record<string, unknown> = {};
  for (const field of fields) {
    if (mode === "edit" && field.createOnly && !raw[field.name]) continue;
    let value = raw[field.name] ?? "";
    if (value === "" && mode === "create") {
      if (field.defaultValue !== undefined) {
        value = field.defaultValue;
      } else if (field.name === "isActive" || field.name === "isAvailable" || field.name === "active") {
        value = "true";
      } else if (field.name === "status" && field.options?.some((opt) => opt.value === "active")) {
        value = "active";
      }
    }
    if (value === "") continue;
    if (field.type === "number" || field.valueType === "number") body[field.name] = Number(value);
    else if (field.valueType === "boolean") body[field.name] = value === "true";
    else if (field.type === "datetime") body[field.name] = new Date(value).toISOString();
    else body[field.name] = value;
  }
  return body;
}
