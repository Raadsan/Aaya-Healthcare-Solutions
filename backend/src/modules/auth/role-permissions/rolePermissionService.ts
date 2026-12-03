import prisma from "../../../../db/prisma.ts";
import { ApiError } from "../../../shared/ApiError.ts";

function flags(access) {
  return {
    canView: access?.canView ?? false,
    canCreate: access?.canCreate ?? false,
    canUpdate: access?.canUpdate ?? false,
    canDelete: access?.canDelete ?? false,
  };
}

function assertUnique(items, getId, label) {
  const seen = new Set();
  for (const item of items) {
    const id = getId(item);
    if (seen.has(id)) {
      throw new ApiError(400, `Duplicate ${label}: ${id}`);
    }
    seen.add(id);
  }
}

export async function getRolePermissionTree(roleId, options: Record<string, any> = {}) {
  const { viewOnly = false, activeOnly = false } = options;

  const role = await prisma.role.findUnique({
    where: { id: roleId },
    select: {
      id: true,
      name: true,
      description: true,
      isSystem: true,
      isActive: true,
    },
  });
  if (!role) {
    throw new ApiError(404, "Role not found");
  }

  const menus = await prisma.menu.findMany({
    where: activeOnly ? { isActive: true } : undefined,
    orderBy: [{ order: "asc" as const }, { id: "asc" as const }],
    include: {
      submenu: {
        where: activeOnly ? { isActive: true } : undefined,
        orderBy: [{ order: "asc" as const }, { id: "asc" as const }],
      },
      roleMenuAccess: {
        where: { roleId },
        include: { roleSubMenuAccess: true },
      },
    },
  });

  const tree = [];
  for (const menu of menus) {
    const access = menu.roleMenuAccess[0];
    const menuFlags = flags(access);
    if (viewOnly && !menuFlags.canView) continue;

    const submenuAccess = new Map(
      (access?.roleSubMenuAccess ?? []).map((item) => [item.subMenuId, item]),
    );
    const submenus = [];

    for (const submenu of menu.submenu) {
      const current = submenuAccess.get(submenu.id);
      const submenuFlags = flags(current);
      if (viewOnly && !submenuFlags.canView) continue;
      submenus.push({
        id: submenu.id,
        menuId: submenu.menuId,
        key: submenu.key,
        title: submenu.title,
        url: submenu.url,
        description: submenu.description,
        order: submenu.order,
        isActive: submenu.isActive,
        accessId: current?.id ?? null,
        ...submenuFlags,
      });
    }

    tree.push({
      id: menu.id,
      key: menu.key,
      title: menu.title,
      url: menu.url,
      icon: menu.icon,
      module: menu.module || "ecommerce",
      description: menu.description,
      order: menu.order,
      isActive: menu.isActive,
      accessId: access?.id ?? null,
      ...menuFlags,
      submenus,
    });
  }

  return { role, menus: tree };
}

export async function setRolePermissions(roleId, body) {
  const role = await prisma.role.findUnique({ where: { id: roleId } });
  if (!role) {
    throw new ApiError(404, "Role not found");
  }

  const menus = body.menus;
  assertUnique(menus, (item) => item.menuId, "menuId");
  for (const menu of menus) {
    assertUnique(menu.submenus, (item) => item.subMenuId, "subMenuId");
  }

  const menuIds = menus.map((item) => item.menuId);
  const foundMenus = menuIds.length
    ? await prisma.menu.findMany({ where: { id: { in: menuIds } }, select: { id: true } })
    : [];
  if (foundMenus.length !== menuIds.length) {
    const found = new Set(foundMenus.map((item) => item.id));
    const missing = menuIds.filter((id) => !found.has(id));
    throw new ApiError(400, `Menus not found: ${missing.join(", ")}`);
  }

  const submenuIds = menus.flatMap((menu) => menu.submenus.map((item) => item.subMenuId));
  const foundSubmenus = submenuIds.length
    ? await prisma.submenu.findMany({
        where: { id: { in: submenuIds } },
        select: { id: true, menuId: true },
      })
    : [];
  const submenuMenu = new Map(foundSubmenus.map((item) => [item.id, item.menuId]));

  for (const menu of menus) {
    for (const submenu of menu.submenus) {
      if (submenuMenu.get(submenu.subMenuId) !== menu.menuId) {
        throw new ApiError(400, `Submenu ${submenu.subMenuId} does not belong to menu ${menu.menuId}`);
      }
    }
  }

  for (const menu of menus) {
    const access = await prisma.roleMenuAccess.upsert({
      where: { roleId_menuId: { roleId, menuId: menu.menuId } },
      create: {
        roleId,
        menuId: menu.menuId,
        canView: menu.canView,
        canCreate: menu.canCreate,
        canUpdate: menu.canUpdate,
        canDelete: menu.canDelete,
      },
      update: {
        canView: menu.canView,
        canCreate: menu.canCreate,
        canUpdate: menu.canUpdate,
        canDelete: menu.canDelete,
      },
    });

    for (const submenu of menu.submenus) {
      await prisma.roleSubMenuAccess.upsert({
        where: {
          roleMenuAccessId_subMenuId: {
            roleMenuAccessId: access.id,
            subMenuId: submenu.subMenuId,
          },
        },
        create: {
          roleMenuAccessId: access.id,
          subMenuId: submenu.subMenuId,
          canView: submenu.canView,
          canCreate: submenu.canCreate,
          canUpdate: submenu.canUpdate,
          canDelete: submenu.canDelete,
        },
        update: {
          canView: submenu.canView,
          canCreate: submenu.canCreate,
          canUpdate: submenu.canUpdate,
          canDelete: submenu.canDelete,
        },
      });
    }
  }

  return getRolePermissionTree(roleId);
}
