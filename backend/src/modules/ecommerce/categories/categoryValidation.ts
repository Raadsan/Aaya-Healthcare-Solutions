import { z } from "zod";
import { formBoolean, formNumber, optionalText } from "../../../shared/formFields.ts";

const slug = z
  .string()
  .trim()
  .min(2)
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/i, "Use letters, numbers, and hyphens")
  .transform((value) => value.toLowerCase());

const categoryFields = {
  name: z.string().trim().min(2).max(120),
  slug,
  description: optionalText(5000),
  imageUrl: optionalText(2048),
  sortOrder: formNumber({ min: 0, max: 10000 }),
  isActive: formBoolean,
};

const subcategoryFields = {
  name: z.string().trim().min(2).max(120),
  slug,
  description: optionalText(5000),
  imageUrl: optionalText(2048),
  sortOrder: formNumber({ min: 0, max: 10000 }),
  isActive: formBoolean,
};

export const listCategoriesSchema = z.object({
  body: z.object({}).passthrough(),
  params: z.object({}).passthrough(),
  query: z.object({
    search: z.string().trim().max(100).optional(),
    isActive: z
      .enum(["true", "false"])
      .optional()
      .transform((value) => (value === undefined ? undefined : value === "true")),
  }),
});

export const categoryIdSchema = z.object({
  body: z.object({}).passthrough(),
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  query: z.object({}).passthrough(),
});

export const createCategorySchema = z.object({
  body: z.object(categoryFields),
  params: z.object({}).passthrough(),
  query: z.object({}).passthrough(),
});

export const updateCategorySchema = z.object({
  body: z
    .object({
      name: categoryFields.name.optional(),
      slug: categoryFields.slug.optional(),
      description: categoryFields.description,
      imageUrl: categoryFields.imageUrl,
      sortOrder: categoryFields.sortOrder,
      isActive: categoryFields.isActive,
    })
    .refine((value) => Object.keys(value).length > 0, {
      message: "At least one field is required",
    }),
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  query: z.object({}).passthrough(),
});

export const createSubcategorySchema = z.object({
  body: z.object(subcategoryFields),
  params: z.object({
    categoryId: z.coerce.number().int().positive(),
  }),
  query: z.object({}).passthrough(),
});

export const updateSubcategorySchema = z.object({
  body: z
    .object({
      name: subcategoryFields.name.optional(),
      slug: subcategoryFields.slug.optional(),
      description: subcategoryFields.description,
      imageUrl: subcategoryFields.imageUrl,
      sortOrder: subcategoryFields.sortOrder,
      isActive: subcategoryFields.isActive,
    })
    .refine((value) => Object.keys(value).length > 0, {
      message: "At least one field is required",
    }),
  params: z.object({
    categoryId: z.coerce.number().int().positive(),
    id: z.coerce.number().int().positive(),
  }),
  query: z.object({}).passthrough(),
});

export const subcategoryIdSchema = z.object({
  body: z.object({}).passthrough(),
  params: z.object({
    categoryId: z.coerce.number().int().positive(),
    id: z.coerce.number().int().positive(),
  }),
  query: z.object({}).passthrough(),
});
