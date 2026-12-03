import prisma from "../../../../db/prisma.ts";
import { ApiError } from "../../../shared/ApiError.ts";
import { removeStoredImage } from "../../../utils/image.ts";

const menuInclude = {
  submenu: {
    orderBy: [{ order: "asc" as const }, { id: "asc" as const }],
  },
};

async function findMenuOrThrow(id) {
  const menu = await prisma.menu.findUnique({
    where: { id },
    include: menuInclude,
  });
  if (!menu) {
    throw new ApiError(404, "Menu not found");
  }
  return menu;
}

async function nextMenuOrder(moduleKey) {
  const result = await prisma.menu.aggregate({
    where: { module: moduleKey },
    _max: { order: true },
  });
  return (result._max.order ?? 0) + 1;
}

async function rewriteMenuOrder(moduleKey) {
  const siblings = await prisma.menu.findMany({
    where: { module: moduleKey },
    orderBy: [{ order: "asc" as const }, { id: "asc" as const }],
  });
  for (let index = 0; index < siblings.length; index += 1) {
    const nextOrder = index + 1;
    if (siblings[index].order !== nextOrder) {
      await prisma.menu.update({ where: { id: siblings[index].id }, data: { order: nextOrder } });
    }
  }
}

async function nextSubmenuOrder(menuId) {
  const result = await prisma.submenu.aggregate({
    where: { menuId },
    _max: { order: true },
  });
  return (result._max.order ?? 0) + 1;
}

async function rewriteSubmenuOrder(menuId) {
  const siblings = await prisma.submenu.findMany({
    where: { menuId },
    orderBy: [{ order: "asc" as const }, { id: "asc" as const }],
  });
  for (let index = 0; index < siblings.length; index += 1) {
    const nextOrder = index + 1;
    if (siblings[index].order !== nextOrder) {
      await prisma.submenu.update({ where: { id: siblings[index].id }, data: { order: nextOrder } });
    }
  }
}

export async function listMenus(query) {
  const search = query.search?.trim();
  const moduleKey = query.module?.trim();
  return prisma.menu.findMany({
    where: {
      ...(query.isActive !== undefined ? { isActive: query.isActive } : {}),
      ...(moduleKey && moduleKey !== "all" ? { module: moduleKey } : {}),
      ...(search
        ? {
            OR: [
              { title: { contains: search } },
              { key: { contains: search } },
              { submenu: { some: { title: { contains: search } } } },
            ],
          }
        : {}),
    },
    include: menuInclude,
    orderBy: [{ order: "asc" as const }, { id: "asc" as const }],
  });
}

export async function getMenu(id) {
  return findMenuOrThrow(id);
}

export async function createMenu(body) {
  const moduleKey = body.module || "ecommerce";
  return prisma.menu.create({
    data: {
      key: body.key,
      title: body.title,
      url: body.url ?? null,
      icon: body.icon ?? null,
      imageUrl: body.imageUrl ?? null,
      description: body.description ?? null,
      order: body.order ?? (await nextMenuOrder(moduleKey)),
      module: moduleKey,
      isActive: body.isActive ?? true,
    },
    include: menuInclude,
  });
}

export async function updateMenu(id, body) {
  const existing = await findMenuOrThrow(id);
  const nextModule = body.module !== undefined ? body.module || "ecommerce" : existing.module;
  const moduleChanged = nextModule !== existing.module;
  const updated = await prisma.menu.update({
    where: { id },
    data: {
      ...(body.key !== undefined ? { key: body.key } : {}),
      ...(body.title !== undefined ? { title: body.title } : {}),
      ...(body.url !== undefined ? { url: body.url } : {}),
      ...(body.icon !== undefined ? { icon: body.icon } : {}),
      ...(body.imageUrl !== undefined ? { imageUrl: body.imageUrl } : {}),
      ...(body.description !== undefined ? { description: body.description } : {}),
      ...(body.order !== undefined && !moduleChanged ? { order: body.order } : {}),
      ...(moduleChanged ? { module: nextModule, order: await nextMenuOrder(nextModule) } : {}),
      ...(body.isActive !== undefined ? { isActive: body.isActive } : {}),
    },
    include: menuInclude,
  });

  if (moduleChanged) {
    await rewriteMenuOrder(existing.module);
  }

  if (body.imageUrl !== undefined && existing.imageUrl && existing.imageUrl !== updated.imageUrl) {
    await removeStoredImage(existing.imageUrl);
  }

  return updated;
}

export async function moveMenu(id, direction) {
  const menu = await findMenuOrThrow(id);
  const siblings = await prisma.menu.findMany({
    where: { module: menu.module },
    orderBy: [{ order: "asc" as const }, { id: "asc" as const }],
  });
  const index = siblings.findIndex((item) => item.id === id);
  const target = direction === "up" ? index - 1 : index + 1;
  if (index < 0 || target < 0 || target >= siblings.length) {
    return menu;
  }
  const other = siblings[target];
  await prisma.menu.update({ where: { id: menu.id }, data: { order: other.order } });
  await prisma.menu.update({ where: { id: other.id }, data: { order: menu.order } });
  if (menu.order === other.order) {
    await prisma.menu.update({ where: { id: menu.id }, data: { order: target + 1 } });
    await prisma.menu.update({ where: { id: other.id }, data: { order: index + 1 } });
  }
  return findMenuOrThrow(id);
}

export async function deleteMenu(id) {
  const menu = await findMenuOrThrow(id);
  await prisma.menu.delete({ where: { id } });
  await rewriteMenuOrder(menu.module);
  await removeStoredImage(menu.imageUrl);
}

export async function createSubmenu(menuId, body) {
  await findMenuOrThrow(menuId);
  return prisma.submenu.create({
    data: {
      menuId,
      key: body.key,
      title: body.title,
      url: body.url,
      description: body.description ?? null,
      order: body.order ?? (await nextSubmenuOrder(menuId)),
      isActive: body.isActive ?? true,
    },
  });
}

export async function updateSubmenu(menuId, id, body) {
  const submenu = await prisma.submenu.findFirst({ where: { id, menuId } });
  if (!submenu) {
    throw new ApiError(404, "Submenu not found");
  }

  return prisma.submenu.update({
    where: { id },
    data: {
      ...(body.key !== undefined ? { key: body.key } : {}),
      ...(body.title !== undefined ? { title: body.title } : {}),
      ...(body.url !== undefined ? { url: body.url } : {}),
      ...(body.description !== undefined ? { description: body.description } : {}),
      ...(body.order !== undefined ? { order: body.order } : {}),
      ...(body.isActive !== undefined ? { isActive: body.isActive } : {}),
    },
  });
}

export async function deleteSubmenu(menuId, id) {
  const submenu = await prisma.submenu.findFirst({ where: { id, menuId } });
  if (!submenu) {
    throw new ApiError(404, "Submenu not found");
  }
  await prisma.submenu.delete({ where: { id } });
  await rewriteSubmenuOrder(menuId);
}

export async function moveSubmenu(menuId, id, direction) {
  const submenu = await prisma.submenu.findFirst({ where: { id, menuId } });
  if (!submenu) {
    throw new ApiError(404, "Submenu not found");
  }
  const siblings = await prisma.submenu.findMany({
    where: { menuId },
    orderBy: [{ order: "asc" as const }, { id: "asc" as const }],
  });
  const index = siblings.findIndex((item) => item.id === id);
  const target = direction === "up" ? index - 1 : index + 1;
  if (index < 0 || target < 0 || target >= siblings.length) {
    return submenu;
  }
  const other = siblings[target];
  await prisma.submenu.update({ where: { id: submenu.id }, data: { order: other.order } });
  await prisma.submenu.update({ where: { id: other.id }, data: { order: submenu.order } });
  if (submenu.order === other.order) {
    await prisma.submenu.update({ where: { id: submenu.id }, data: { order: target + 1 } });
    await prisma.submenu.update({ where: { id: other.id }, data: { order: index + 1 } });
  }
  return prisma.submenu.findFirst({ where: { id, menuId } });
}
