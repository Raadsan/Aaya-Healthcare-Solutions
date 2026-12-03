import { z } from "zod";

export const optionalText = (max: number) =>
  z.preprocess(
    (value) => (value === "" ? null : value),
    z.string().trim().max(max).optional().nullable(),
  );

export const formBoolean = z.preprocess((value) => {
  if (value === "" || value === undefined || value === null) return undefined;
  if (typeof value === "boolean") return value;
  const normalized = String(value).trim().toLowerCase();
  if (normalized === "true" || normalized === "1") return true;
  if (normalized === "false" || normalized === "0") return false;
  return value;
}, z.boolean().optional());

export function formNumber({ min = 0, max = Number.MAX_SAFE_INTEGER, required = false } = {}) {
  const schema = z.coerce.number().int().min(min).max(max);
  return z.preprocess(
    (value) => (value === "" || value === undefined || value === null ? undefined : value),
    required ? schema : schema.optional(),
  );
}

export function formDecimal({ min = 0, max = 999999999, required = false } = {}) {
  const schema = z.coerce.number().min(min).max(max);
  return z.preprocess(
    (value) => (value === "" || value === undefined || value === null ? undefined : value),
    required ? schema : schema.optional(),
  );
}

export function formDate({ required = false } = {}) {
  const schema = z.coerce.date();
  return z.preprocess(
    (value) => (value === "" || value === undefined || value === null ? undefined : value),
    required ? schema : schema.optional(),
  );
}
