import prisma from "../../../../db/prisma.ts";
import { ApiError } from "../../../shared/ApiError.ts";
import { buildMeta } from "../../../shared/pagination.ts";
import { activeWindow } from "./productFlags.ts";
import { removeStoredImage } from "../../../utils/image.ts";

const cardSelect = {
  id: true,
  name: true,
  slug: true,
  price: true,
  imageUrl: true,
  isActive: true,
};

function promotionInclude(customerId?: number | null) {
  const now = new Date();
  const discountFor = customerId
    ? { OR: [{ targetType: "all" }, { targetType: "individual", customerId }] }
    : { targetType: "all" };
  return {
    category: { select: { id: true, name: true, slug: true } },
    subcategory: { select: { id: true, name: true, slug: true } },
    images: { orderBy: [{ sortOrder: "asc" as const }, { id: "asc" as const }] },
    variants: { where: { isActive: true }, orderBy: { id: "asc" as const } },
    features: { where: activeWindow(now), take: 1 },
    discounts: { where: { ...activeWindow(now), ...discountFor }, orderBy: { percent: "desc" as const }, take: 1 },
  };
}

async function assertCategory(categoryId, subcategoryId) {
  const category = await prisma.category.findUnique({ where: { id: categoryId } });
  if (!category) throw new ApiError(400, "Category not found");

  if (subcategoryId) {
    const subcategory = await prisma.subcategory.findFirst({
      where: { id: subcategoryId, categoryId },
    });
    if (!subcategory) throw new ApiError(400, "Subcategory does not belong to this category");
  }
}

function productData(body) {
  return {
    ...(body.name !== undefined ? { name: body.name } : {}),
    ...(body.slug !== undefined ? { slug: body.slug } : {}),
    ...(body.description !== undefined ? { description: body.description } : {}),
    ...(body.shortDescription !== undefined ? { shortDescription: body.shortDescription } : {}),
    ...(body.brand !== undefined ? { brand: body.brand } : {}),
    ...(body.categoryId !== undefined ? { categoryId: body.categoryId } : {}),
    ...(body.subcategoryId !== undefined ? { subcategoryId: body.subcategoryId } : {}),
    ...(body.price !== undefined ? { price: body.price } : {}),
    ...(body.compareAtPrice !== undefined ? { compareAtPrice: body.compareAtPrice } : {}),
    ...(body.costPrice !== undefined ? { costPrice: body.costPrice } : {}),
    ...(body.tax !== undefined ? { tax: body.tax } : {}),
    ...(body.imageUrl !== undefined ? { imageUrl: body.imageUrl } : {}),
    ...(body.isActive !== undefined ? { isActive: body.isActive } : {}),
    ...(body.minStockLevel !== undefined ? { minStockLevel: body.minStockLevel } : {}),
  };
}

async function warehouseStockByProduct(ids) {
  if (!ids.length) return new Map();
  const positions = await prisma.inventoryPosition.findMany({
    where: {
      productId: { in: ids },
      warehouse: { isActive: true, isSellable: true, isTransit: false },
    },
    select: { productId: true, quantityOnHand: true, quantityReserved: true },
  });
  const totals = new Map();
  for (const row of positions) {
    const available = Math.max(0, Number(row.quantityOnHand) - Number(row.quantityReserved));
    totals.set(row.productId, (totals.get(row.productId) || 0) + available);
  }
  return totals;
}

function withWarehouseStock(product, available) {
  return { ...product, stockQuantity: available, warehouseStock: available };
}

async function ratingsByProduct(ids) {
  if (!ids.length) return new Map();
  const rows = await prisma.review.groupBy({
    by: ["productId"],
    where: { productId: { in: ids }, isApproved: true },
    _avg: { rating: true },
    _count: { _all: true },
  });
  return new Map(
    rows.map((row) => [
      row.productId,
      { ratingAverage: Math.round((row._avg.rating ?? 0) * 10) / 10, ratingCount: row._count._all },
    ]),
  );
}

function withRating(product, ratings) {
  return { ...product, ...(ratings.get(product.id) ?? { ratingAverage: 0, ratingCount: 0 }) };
}

function withVisibleDiscount(product) {
  const discount = product.discounts?.[0];
  if (!discount) return product;
  return {
    ...product,
    discountType: "percent",
    discountValue: Number(discount.percent ?? 0),
  };
}

function productOrder(sort) {
  if (sort === "top") return [{ orderItems: { _count: "desc" as const } }, { id: "desc" as const }];
  if (sort === "price_asc") return [{ price: "asc" as const }, { id: "desc" as const }];
  if (sort === "price_desc") return [{ price: "desc" as const }, { id: "desc" as const }];
  return [{ createdAt: "desc" as const }, { id: "desc" as const }];
}

export async function listProducts(query, customerId?: number | null) {
  const search = query.search?.trim();
  const now = new Date();
  const visibleDiscount = {
    discounts: {
      some: {
        ...activeWindow(now),
        ...(customerId
          ? { OR: [{ targetType: "all" }, { targetType: "individual", customerId }] }
          : { targetType: "all" }),
      },
    },
  };
  const filters = [];
  if (query.onSale === true) filters.push({ OR: [{ discountValue: { gt: 0 } }, visibleDiscount] });
  if (query.onSale === false) filters.push({ AND: [{ discountValue: { lte: 0 } }, { NOT: visibleDiscount }] });
  if (search) {
    filters.push({
      OR: [
        { name: { contains: search } },
        { slug: { contains: search } },
        { brand: { contains: search } },
      ],
    });
  }
  const where = {
    ...(query.categoryId ? { categoryId: query.categoryId } : {}),
    ...(query.subcategoryId ? { subcategoryId: query.subcategoryId } : {}),
    ...(query.isActive !== undefined ? { isActive: query.isActive } : {}),
    ...(query.isFeatured !== undefined ? { isFeatured: query.isFeatured } : {}),
    ...(filters.length === 1 ? filters[0] : filters.length ? { AND: filters } : {}),
  };

  const [items, total] = await Promise.all([
    prisma.product.findMany({
      where,
      include: promotionInclude(customerId),
      orderBy: productOrder(query.sort) as any,
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    prisma.product.count({ where }),
  ]);
  const ids = items.map((item) => item.id);
  const [stock, ratings] = await Promise.all([warehouseStockByProduct(ids), ratingsByProduct(ids)]);
  return {
    items: items.map((item) => withVisibleDiscount(withRating(withWarehouseStock(item, stock.get(item.id) || 0), ratings))),
    meta: buildMeta(query.page, query.limit, total),
  };
}

export async function getProduct(id, customerId?: number | null) {
  const product = await prisma.product.findUnique({
    where: { id },
    include: {
      ...promotionInclude(customerId),
      reviews: {
        where: { isApproved: true },
        orderBy: { createdAt: "desc" as const },
        take: 20,
        include: { customer: { select: { id: true, name: true } } },
      },
    },
  });
  if (!product) throw new ApiError(404, "Product not found");
  const [stock, ratings] = await Promise.all([
    warehouseStockByProduct([product.id]),
    ratingsByProduct([product.id]),
  ]);
  return withVisibleDiscount(withRating(withWarehouseStock(product, stock.get(product.id) || 0), ratings));
}

export async function createProduct(body, gallery = []) {
  await assertCategory(body.categoryId, body.subcategoryId);
  const imageUrl = body.imageUrl ?? gallery[0] ?? null;

  const imageRecords = [];
  if (imageUrl) {
    imageRecords.push({
      url: imageUrl,
      sortOrder: 0,
      isPrimary: true,
    });
  }
  gallery.forEach((url) => {
    if (url !== imageUrl) {
      imageRecords.push({
        url,
        sortOrder: imageRecords.length,
        isPrimary: imageRecords.length === 0,
      });
    }
  });

  return prisma.product.create({
    data: {
      ...productData({ ...body, imageUrl }),
      tax: body.tax ?? 0,
      isActive: body.isActive ?? true,
      stockQuantity: 0,
      minStockLevel: body.minStockLevel ?? 0,
      images: {
        create: imageRecords,
      },
    } as any,
    include: promotionInclude(),
  });
}

export async function updateProduct(id, body, gallery = []) {
  const existing = await prisma.product.findUnique({ where: { id }, include: { images: true } });
  if (!existing) throw new ApiError(404, "Product not found");

  const categoryId = body.categoryId ?? existing.categoryId;
  const subcategoryId = body.subcategoryId === undefined ? existing.subcategoryId : body.subcategoryId;
  await assertCategory(categoryId, subcategoryId);

  const updated = await prisma.product.update({
    where: { id },
    data: {
      ...productData(body),
      ...(gallery.length
        ? {
            images: {
              create: gallery.map((url, index) => ({
                url,
                sortOrder: existing.images.length + index,
                isPrimary: false,
              })),
            },
          }
        : {}),
    },
    include: promotionInclude(),
  });

  if (body.imageUrl !== undefined && existing.imageUrl && existing.imageUrl !== updated.imageUrl) {
    await removeStoredImage(existing.imageUrl);
  }

  return updated;
}

export async function deleteProduct(id) {
  const product = await prisma.product.findUnique({ where: { id }, include: { images: true } });
  if (!product) throw new ApiError(404, "Product not found");

  const sold = await prisma.orderitem.count({ where: { productId: id } });
  if (sold > 0) throw new ApiError(400, "Product is used by an order and cannot be deleted");

  await prisma.product.delete({ where: { id } });
  await removeStoredImage(product.imageUrl);
  await Promise.all(product.images.map((image) => removeStoredImage(image.url)));
}

export async function deleteProductImage(productId, id) {
  const image = await prisma.productImage.findFirst({ where: { id, productId } });
  if (!image) throw new ApiError(404, "Product image not found");
  await prisma.productImage.delete({ where: { id } });
  await removeStoredImage(image.url);
}

export async function createVariant(productId, body) {
  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product) throw new ApiError(404, "Product not found");

  return prisma.productVariant.create({
    data: {
      productId,
      name: body.name,
      sku: body.sku ?? null,
      price: body.price ?? null,
      stockQuantity: body.stockQuantity ?? 0,
      isActive: body.isActive ?? true,
    },
  });
}

export async function updateVariant(productId, id, body) {
  const existing = await prisma.productVariant.findFirst({ where: { id, productId } });
  if (!existing) throw new ApiError(404, "Variant not found");

  return prisma.productVariant.update({
    where: { id },
    data: {
      ...(body.name !== undefined ? { name: body.name } : {}),
      ...(body.sku !== undefined ? { sku: body.sku } : {}),
      ...(body.price !== undefined ? { price: body.price } : {}),
      ...(body.stockQuantity !== undefined ? { stockQuantity: body.stockQuantity } : {}),
      ...(body.isActive !== undefined ? { isActive: body.isActive } : {}),
    },
  });
}

export async function deleteVariant(productId, id) {
  const existing = await prisma.productVariant.findFirst({ where: { id, productId } });
  if (!existing) throw new ApiError(404, "Variant not found");
  await prisma.productVariant.delete({ where: { id } });
}

export async function listApprovedReviews(productId, query) {
  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product) throw new ApiError(404, "Product not found");

  const where = { productId, isApproved: true };
  const [items, total] = await Promise.all([
    prisma.review.findMany({
      where,
      include: { customer: { select: { id: true, name: true } } },
      orderBy: { createdAt: "desc" as const },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    prisma.review.count({ where }),
  ]);

  return { items, meta: buildMeta(query.page, query.limit, total) };
}

export { cardSelect };
