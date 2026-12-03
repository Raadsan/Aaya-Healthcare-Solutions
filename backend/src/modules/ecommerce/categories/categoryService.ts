import prisma from "../../../../db/prisma.ts";
import { ApiError } from "../../../shared/ApiError.ts";
import { removeStoredImage } from "../../../utils/image.ts";

const categoryInclude = {
  subcategories: {
    orderBy: [{ sortOrder: "asc" as const }, { id: "asc" as const }],
  },
};

async function findCategoryOrThrow(id) {
  const category = await prisma.category.findUnique({
    where: { id },
    include: categoryInclude as any,
  });
  if (!category) {
    throw new ApiError(404, "Category not found");
  }
  return category;
}

export async function listCategories(query) {
  const search = query.search?.trim();
  return prisma.category.findMany({
    where: {
      ...(query.isActive !== undefined ? { isActive: query.isActive } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search } },
              { slug: { contains: search } },
              { subcategories: { some: { name: { contains: search } } } },
            ],
          }
        : {}),
    },
    include: categoryInclude as any,
    orderBy: [{ sortOrder: "asc" as const }, { id: "asc" as const }],
  });
}

export async function getCategory(id) {
  return findCategoryOrThrow(id);
}

export async function createCategory(body) {
  return prisma.category.create({
    data: {
      name: body.name,
      slug: body.slug,
      description: body.description ?? null,
      imageUrl: body.imageUrl ?? null,
      sortOrder: body.sortOrder ?? 0,
      isActive: body.isActive ?? true,
    },
    include: categoryInclude as any,
  });
}

export async function updateCategory(id, body) {
  const existing = await findCategoryOrThrow(id);
  const updated = await prisma.category.update({
    where: { id },
    data: {
      ...(body.name !== undefined ? { name: body.name } : {}),
      ...(body.slug !== undefined ? { slug: body.slug } : {}),
      ...(body.description !== undefined ? { description: body.description } : {}),
      ...(body.imageUrl !== undefined ? { imageUrl: body.imageUrl } : {}),
      ...(body.sortOrder !== undefined ? { sortOrder: body.sortOrder } : {}),
      ...(body.isActive !== undefined ? { isActive: body.isActive } : {}),
    },
    include: categoryInclude as any,
  });

  if (body.imageUrl !== undefined && existing.imageUrl && existing.imageUrl !== updated.imageUrl) {
    await removeStoredImage(existing.imageUrl);
  }

  return updated;
}

export async function deleteCategory(id) {
  const category = await findCategoryOrThrow(id);
  await prisma.category.delete({ where: { id } });
  await removeStoredImage(category.imageUrl);
  await Promise.all(category.subcategories.map((subcategory) => removeStoredImage(subcategory.imageUrl)));
}

export async function createSubcategory(categoryId, body) {
  await findCategoryOrThrow(categoryId);
  return prisma.subcategory.create({
    data: {
      categoryId,
      name: body.name,
      slug: body.slug,
      description: body.description ?? null,
      imageUrl: body.imageUrl ?? null,
      sortOrder: body.sortOrder ?? 0,
      isActive: body.isActive ?? true,
    },
  });
}

export async function updateSubcategory(categoryId, id, body) {
  const existing = await prisma.subcategory.findFirst({ where: { id, categoryId } });
  if (!existing) {
    throw new ApiError(404, "Subcategory not found");
  }

  const updated = await prisma.subcategory.update({
    where: { id },
    data: {
      ...(body.name !== undefined ? { name: body.name } : {}),
      ...(body.slug !== undefined ? { slug: body.slug } : {}),
      ...(body.description !== undefined ? { description: body.description } : {}),
      ...(body.imageUrl !== undefined ? { imageUrl: body.imageUrl } : {}),
      ...(body.sortOrder !== undefined ? { sortOrder: body.sortOrder } : {}),
      ...(body.isActive !== undefined ? { isActive: body.isActive } : {}),
    },
  });

  if (body.imageUrl !== undefined && existing.imageUrl && existing.imageUrl !== updated.imageUrl) {
    await removeStoredImage(existing.imageUrl);
  }

  return updated;
}

export async function deleteSubcategory(categoryId, id) {
  const subcategory = await prisma.subcategory.findFirst({ where: { id, categoryId } });
  if (!subcategory) {
    throw new ApiError(404, "Subcategory not found");
  }
  await prisma.subcategory.delete({ where: { id } });
  await removeStoredImage(subcategory.imageUrl);
}
