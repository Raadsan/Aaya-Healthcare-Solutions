import { z } from "zod";
import { formBoolean, formNumber, optionalText } from "../../../shared/formFields.ts";

const slug = z
  .string()
  .trim()
  .min(2)
  .max(60)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/i, "Use letters, numbers, and hyphens")
  .transform((value) => value.toLowerCase());

const menuFields = {
  key: slug,
  title: z.string().trim().min(2).max(120),
  url: optionalText(200),
  icon: optionalText(80),
  imageUrl: optionalText(2048),
  description: optionalText(500),
  order: formNumber({ min: 0, max: 10000 }),
  module: optionalText(40),
  isActive: formBoolean,
};

const submenuFields = {
  key: slug,
  title: z.string().trim().min(2).max(120),
  url: z.string().trim().min(1).max(200),
  description: optionalText(500),
  order: formNumber({ min: 0, max: 10000 }),
  isActive: formBoolean,
};

export const listMenusSchema = z.object({
  body: z.object({}).passthrough(),
  params: z.object({}).passthrough(),
  query: z.object({
    search: z.string().trim().max(100).optional(),
    module: z.string().trim().max(40).optional(),
    isActive: z
      .enum(["true", "false"])
      .optional()
      .transform((value) => (value === undefined ? undefined : value === "true")),
  }),
});

export const menuIdSchema = z.object({
  body: z.object({}).passthrough(),
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  query: z.object({}).passthrough(),
});

export const createMenuSchema = z.object({
  body: z.object(menuFields),
  params: z.object({}).passthrough(),
  query: z.object({}).passthrough(),
});

export const updateMenuSchema = z.object({
  body: z
    .object({
      key: menuFields.key.optional(),
      title: menuFields.title.optional(),
      url: menuFields.url,
      icon: menuFields.icon,
      imageUrl: menuFields.imageUrl,
      description: menuFields.description,
      order: menuFields.order,
      module: menuFields.module,
      isActive: menuFields.isActive,
    })
    .refine((value) => Object.keys(value).length > 0, {
      message: "At least one field is required",
    }),
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  query: z.object({}).passthrough(),
});

export const createSubmenuSchema = z.object({
  body: z.object(submenuFields),
  params: z.object({
    menuId: z.coerce.number().int().positive(),
  }),
  query: z.object({}).passthrough(),
});

export const updateSubmenuSchema = z.object({
  body: z
    .object({
      key: submenuFields.key.optional(),
      title: submenuFields.title.optional(),
      url: submenuFields.url.optional(),
      description: submenuFields.description,
      order: submenuFields.order,
      isActive: submenuFields.isActive,
    })
    .refine((value) => Object.keys(value).length > 0, {
      message: "At least one field is required",
    }),
  params: z.object({
    menuId: z.coerce.number().int().positive(),
    id: z.coerce.number().int().positive(),
  }),
  query: z.object({}).passthrough(),
});

export const moveMenuSchema = z.object({
  body: z.object({
    direction: z.enum(["up", "down"]),
  }),
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  query: z.object({}).passthrough(),
});

export const moveSubmenuSchema = z.object({
  body: z.object({
    direction: z.enum(["up", "down"]),
  }),
  params: z.object({
    menuId: z.coerce.number().int().positive(),
    id: z.coerce.number().int().positive(),
  }),
  query: z.object({}).passthrough(),
});

export const submenuIdSchema = z.object({
  body: z.object({}).passthrough(),
  params: z.object({
    menuId: z.coerce.number().int().positive(),
    id: z.coerce.number().int().positive(),
  }),
  query: z.object({}).passthrough(),
});
