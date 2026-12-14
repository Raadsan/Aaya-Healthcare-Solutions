"use client";

import { useEffect, useState } from "react";

import type { AuthSession } from "@/api/types";
import { readSession } from "@/lib/session";

export function useSession() {
  const [session, setSession] = useState<AuthSession | null | undefined>(undefined);

  useEffect(() => {
    setSession(readSession());
  }, []);

  return session;
}
