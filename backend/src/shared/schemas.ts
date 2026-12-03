import { z, type ZodRawShape, type ZodTypeAny } from "zod";

export const emptyRecord = z.object({}).passthrough();

export const idParam = z.object({
  id: z.coerce.number().int().positive(),
});

export const booleanQuery = z
  .enum(["true", "false"])
  .optional()
  .transform((value) => (value === undefined ? undefined : value === "true"));

export function pagingQuery(shape: ZodRawShape = {}) {
  return z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(10),
    search: z.string().trim().max(100).optional(),
    ...shape,
  });
}

export function requestSchema({
  body = emptyRecord,
  params = emptyRecord,
  query = emptyRecord,
}: {
  body?: ZodTypeAny;
  params?: ZodTypeAny;
  query?: ZodTypeAny;
} = {}) {
  return z.object({ body, params, query });
}
