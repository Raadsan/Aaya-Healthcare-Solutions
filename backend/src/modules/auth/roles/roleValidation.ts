import { z } from "zod";

const roleBody = {
  name: z.string().trim().min(2).max(50),
  description: z.string().trim().max(500).optional().nullable(),
  isActive: z.boolean().optional(),
};

export const listRolesSchema = z.object({
  body: z.object({}).passthrough(),
  params: z.object({}).passthrough(),
  query: z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(10),
    search: z.string().trim().max(100).optional(),
    isActive: z
      .enum(["true", "false"])
      .optional()
      .transform((value) => (value === undefined ? undefined : value === "true")),
  }),
});

export const roleIdSchema = z.object({
  body: z.object({}).passthrough(),
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  query: z.object({}).passthrough(),
});

export const createRoleSchema = z.object({
  body: z.object(roleBody),
  params: z.object({}).passthrough(),
  query: z.object({}).passthrough(),
});

export const updateRoleSchema = z.object({
  body: z
    .object({
      name: roleBody.name.optional(),
      description: roleBody.description,
      isActive: roleBody.isActive,
    })
    .refine((value) => Object.keys(value).length > 0, {
      message: "At least one field is required",
    }),
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  query: z.object({}).passthrough(),
});
