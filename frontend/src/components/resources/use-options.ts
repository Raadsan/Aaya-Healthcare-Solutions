"use client";

import { useEffect, useState } from "react";

import { getList } from "@/api/http";
import type { FieldOption } from "@/components/data/types";

export function useOptions(url: string, labelKey: string) {
  const [options, setOptions] = useState<FieldOption[]>([]);

  useEffect(() => {
    let active = true;
    getList<Record<string, unknown>>(url, { limit: 100 })
      .then((result) => {
        if (!active) return;
        setOptions(
          result.rows.map((row) => ({
            value: String(row.id),
            label: String(row[labelKey] ?? row.id),
          })),
        );
      })
      .catch(() => {
        if (active) setOptions([]);
      });
    return () => {
      active = false;
    };
  }, [labelKey, url]);

  return options;
}

export function useCustomerOptions() {
  const [options, setOptions] = useState<FieldOption[]>([]);

  useEffect(() => {
    let active = true;
    getList<Record<string, unknown>>("/customers", { limit: 100 })
      .then((result) => {
        if (!active) return;
        setOptions(
          result.rows.map((row) => {
            const name = String(row.name || "Customer");
            const phone = row.phone ? ` - ${row.phone}` : "";
            const email = row.email ? ` (${row.email})` : "";
            return {
              value: String(row.id),
              label: `${name}${phone}${email}`,
            };
          }),
        );
      })
      .catch(() => {
        if (active) setOptions([]);
      });
    return () => {
      active = false;
    };
  }, []);

  return options;
}
