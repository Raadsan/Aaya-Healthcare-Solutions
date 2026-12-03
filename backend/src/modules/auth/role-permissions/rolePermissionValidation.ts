import { z } from "zod";

const flags = {
  canView: z.boolean(),
  canCreate: z.boolean(),
  canUpdate: z.boolean(),
  canDelete: z.boolean(),
};

export const rolePermissionParamsSchema = z.object({
  body: z.object({}).passthrough(),
  params: z.object({
    roleId: z.coerce.number().int().positive(),
  }),
  query: z.object({}).passthrough(),
});

export const setRolePermissionsSchema = z.object({
  body: z.object({
    menus: z.array(
      z.object({
        menuId: z.number().int().positive(),
        ...flags,
        submenus: z
          .array(
            z.object({
              subMenuId: z.number().int().positive(),
              ...flags,
            }),
          )
          .default([]),
      }),
    ),
  }),
  params: z.object({
    roleId: z.coerce.number().int().positive(),
  }),
  query: z.object({}).passthrough(),
});
