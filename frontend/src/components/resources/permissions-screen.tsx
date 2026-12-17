"use client";

import { Fragment, useEffect, useMemo, useState } from "react";

import { apiErrorMessage } from "@/api/errors";
import { getData, getList, sendJson } from "@/api/http";
import type { AccessFlags, MenuAccess } from "@/api/types";
import { PageHeading } from "@/components/data/data-table";
import { Button } from "@/components/ui/button";
import { useAccess, useApp } from "@/components/shell/app-state";
import { MODULE_ORDER, moduleLabel } from "@/lib/modules";

type PermissionTree = {
  role: { id: number; name: string };
  menus: MenuAccess[];
};

const flags: Array<keyof AccessFlags> = ["canView", "canCreate", "canUpdate", "canDelete"];

export function PermissionsScreen() {
  const access = useAccess("config", "permissions");
  const { refreshProfile } = useApp();
  const [roles, setRoles] = useState<Array<{ id: number; name: string }>>([]);
  const [roleId, setRoleId] = useState("");
  const [moduleKey, setModuleKey] = useState("");
  const [tree, setTree] = useState<MenuAccess[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const modules = useMemo(() => {
    const keys = Array.from(new Set(tree.map((menu) => menu.module || "ecommerce")));
    const known = new Set<string>(MODULE_ORDER);
    return [...MODULE_ORDER.filter((key) => keys.includes(key)), ...keys.filter((key) => !known.has(key))];
  }, [tree]);

  const visibleMenus = useMemo(
    () => tree.filter((menu) => (menu.module || "ecommerce") === moduleKey),
    [moduleKey, tree],
  );

  useEffect(() => {
    getList<{ id: number; name: string }>("/roles", { limit: 100 })
      .then((result) => {
        setRoles(result.rows);
        if (result.rows[0]) setRoleId(String(result.rows[0].id));
      })
      .catch((caught) => setError(apiErrorMessage(caught)));
  }, []);

  useEffect(() => {
    if (!roleId) return;
    getData<PermissionTree>(`/role-permissions/${roleId}`)
      .then((result) => {
        setTree(result.menus);
        const nextModules = Array.from(new Set(result.menus.map((menu) => menu.module || "ecommerce")));
        const preferred = MODULE_ORDER.find((key) => nextModules.includes(key)) ?? nextModules[0] ?? "";
        setModuleKey((current) => (current && nextModules.includes(current) ? current : preferred));
      })
      .catch((caught) => setError(apiErrorMessage(caught)));
  }, [roleId]);

  function setFlag(menuId: number, flag: keyof AccessFlags, value: boolean, submenuId?: number) {
    setTree((current) =>
      current.map((menu) => {
        if (menu.id !== menuId) return menu;
        if (submenuId === undefined) return { ...menu, [flag]: value };
        return {
          ...menu,
          submenus: menu.submenus.map((submenu) => (submenu.id === submenuId ? { ...submenu, [flag]: value } : submenu)),
        };
      }),
    );
  }

  function setVisibleFlags(value: boolean) {
    const ids = new Set(visibleMenus.map((menu) => menu.id));
    setTree((current) =>
      current.map((menu) => {
        if (!ids.has(menu.id)) return menu;
        return {
          ...menu,
          canView: value,
          canCreate: value,
          canUpdate: value,
          canDelete: value,
          submenus: menu.submenus.map((submenu) => ({
            ...submenu,
            canView: value,
            canCreate: value,
            canUpdate: value,
            canDelete: value,
          })),
        };
      }),
    );
  }

  async function save() {
    setPending(true);
    setError(null);
    try {
      await sendJson("put", `/role-permissions/${roleId}`, {
        menus: visibleMenus.map((menu) => ({
          menuId: menu.id,
          canView: menu.canView,
          canCreate: menu.canCreate,
          canUpdate: menu.canUpdate,
          canDelete: menu.canDelete,
          submenus: menu.submenus.map((submenu) => ({
            subMenuId: submenu.id,
            canView: submenu.canView,
            canCreate: submenu.canCreate,
            canUpdate: submenu.canUpdate,
            canDelete: submenu.canDelete,
          })),
        })),
      });
      await refreshProfile();
    } catch (caught) {
      setError(apiErrorMessage(caught));
    } finally {
      setPending(false);
    }
  }

  if (!access.canView) return <p className="text-sm text-muted-foreground">You do not have access to permissions.</p>;

  return (
    <section>
      <PageHeading
        title="Role permissions"
        description="Choose a module first, then grant menus that belong to it. Saving keeps permissions for other modules."
        action={
          access.canUpdate ? (
            <Button type="button" onClick={save} disabled={pending || !roleId}>
              {pending ? "Saving..." : "Save"}
            </Button>
          ) : null
        }
      />
      <div className="mb-4 grid gap-4 sm:grid-cols-2 lg:max-w-xl">
        <label className="grid gap-1.5 text-sm font-medium">
          Role
          <select className="h-9 rounded-lg border border-input bg-transparent px-2" value={roleId} onChange={(event) => setRoleId(event.target.value)}>
            {roles.map((role) => (
              <option key={role.id} value={role.id}>
                {role.name}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1.5 text-sm font-medium">
          Module
          <select className="h-9 rounded-lg border border-input bg-transparent px-2" value={moduleKey} onChange={(event) => setModuleKey(event.target.value)}>
            {modules.map((key) => (
              <option key={key} value={key}>
                {moduleLabel(key)}
              </option>
            ))}
          </select>
        </label>
      </div>
      {error ? <p className="mb-3 text-sm text-destructive">{error}</p> : null}
      {access.canUpdate && visibleMenus.length > 0 ? (
        <div className="mb-3 flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={() => setVisibleFlags(true)}>
            Check all
          </Button>
          <Button type="button" variant="outline" onClick={() => setVisibleFlags(false)}>
            Uncheck all
          </Button>
        </div>
      ) : null}
      <div className="overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
        <table className="w-full text-sm">
          <thead className="border-b bg-muted/40 text-xs text-muted-foreground">
            <tr>
              <th className="px-4 py-3 text-left font-medium">Menu</th>
              {flags.map((flag) => (
                <th key={flag} className="px-3 py-3 font-medium">
                  {flag.replace("can", "")}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visibleMenus.length === 0 ? (
              <tr>
                <td className="px-4 py-8 text-sm text-muted-foreground" colSpan={flags.length + 1}>
                  Choose a module to see its menus.
                </td>
              </tr>
            ) : (
              visibleMenus.map((menu) => (
                <Fragment key={menu.id}>
                  <tr className="border-b">
                    <td className="px-4 py-3 font-medium">{menu.title}</td>
                    {flags.map((flag) => (
                      <td key={flag} className="px-3 py-3 text-center">
                        <input
                          type="checkbox"
                          checked={menu[flag]}
                          disabled={!access.canUpdate}
                          aria-label={`${menu.title} ${flag}`}
                          onChange={(event) => setFlag(menu.id, flag, event.target.checked)}
                        />
                      </td>
                    ))}
                  </tr>
                  {menu.submenus.map((submenu) => (
                    <tr key={submenu.id} className="border-b bg-muted/20">
                      <td className="px-4 py-2 pl-8 text-muted-foreground">{submenu.title}</td>
                      {flags.map((flag) => (
                        <td key={flag} className="px-3 py-2 text-center">
                          <input
                            type="checkbox"
                            checked={submenu[flag]}
                            disabled={!access.canUpdate}
                            aria-label={`${submenu.title} ${flag}`}
                            onChange={(event) => setFlag(menu.id, flag, event.target.checked, submenu.id)}
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </Fragment>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
