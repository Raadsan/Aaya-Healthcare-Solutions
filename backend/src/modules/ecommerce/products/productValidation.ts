import { z } from "zod";
import { formBoolean, formDecimal, formNumber, optionalText } from "../../../shared/formFields.ts";
import { booleanQuery, idParam, pagingQuery, requestSchema } from "../../../shared/schemas.ts";

const slug = z
  .string()
  .trim()
  .min(2)
  .max(140)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/i, "Use letters, numbers, and hyphens")
  .transform((value) => value.toLowerCase());

const productFields = {
  name: z.string().trim().min(2).max(180),
  slug,
  description: optionalText(10000),
  shortDescription: optionalText(512),
  brand: optionalText(120),
  categoryId: formNumber({ min: 1, required: true }),
  subcategoryId: formNumber({ min: 1 }),
  price: formDecimal({ min: 0, required: true }),
  compareAtPrice: formDecimal({ min: 0 }),
  costPrice: formDecimal({ min: 0 }),
  tax: formDecimal({ min: 0, max: 100 }),
  imageUrl: optionalText(2048),
  isActive: formBoolean,
  stockQuantity: formNumber({ min: 0 }),
  minStockLevel: formNumber({ min: 0 }),
};

const variantFields = {
  name: z.string().trim().min(1).max(120),
  sku: optionalText(64),
  price: formDecimal({ min: 0 }),
  stockQuantity: formNumber({ min: 0 }),
  isActive: formBoolean,
};

export const listProductsSchema = requestSchema({
  query: pagingQuery({
    categoryId: z.coerce.number().int().positive().optional(),
    subcategoryId: z.coerce.number().int().positive().optional(),
    isActive: booleanQuery,
    isFeatured: booleanQuery,
    onSale: booleanQuery,
    sort: z.enum(["newest", "top", "price_asc", "price_desc"]).optional(),
  }),
});

export const productIdSchema = requestSchema({ params: idParam });

export const createProductSchema = requestSchema({
  body: z.object(productFields),
});

export const updateProductSchema = requestSchema({
  body: z
    .object({
      name: productFields.name.optional(),
      slug: productFields.slug.optional(),
      description: productFields.description,
      shortDescription: productFields.shortDescription,
      brand: productFields.brand,
      categoryId: productFields.categoryId.optional(),
      subcategoryId: productFields.subcategoryId,
      price: productFields.price.optional(),
      compareAtPrice: productFields.compareAtPrice,
      costPrice: productFields.costPrice,
      tax: productFields.tax,
      imageUrl: productFields.imageUrl,
      isActive: productFields.isActive,
      stockQuantity: productFields.stockQuantity,
      minStockLevel: productFields.minStockLevel,
    })
    .refine((value) => Object.keys(value).length > 0, { message: "At least one field is required" }),
  params: idParam,
});

export const createVariantSchema = requestSchema({
  body: z.object(variantFields),
  params: z.object({ productId: z.coerce.number().int().positive() }),
});

export const updateVariantSchema = requestSchema({
  body: z
    .object({
      name: variantFields.name.optional(),
      sku: variantFields.sku,
      price: variantFields.price,
      stockQuantity: variantFields.stockQuantity,
      isActive: variantFields.isActive,
    })
    .refine((value) => Object.keys(value).length > 0, { message: "At least one field is required" }),
  params: z.object({
    productId: z.coerce.number().int().positive(),
    id: z.coerce.number().int().positive(),
  }),
});

export const variantIdSchema = requestSchema({
  params: z.object({
    productId: z.coerce.number().int().positive(),
    id: z.coerce.number().int().positive(),
  }),
});

export const productReviewsSchema = requestSchema({
  params: idParam,
  query: pagingQuery(),
});
