"use client";

import { useEffect, useState } from "react";
import {
  isAdminHostname,
  isAdminHostSeparationEnabled,
  toAdminHref,
} from "@/lib/admin-routes";

export function useIsDedicatedAdminHost() {
  const [isDedicated, setIsDedicated] = useState(() => isAdminHostSeparationEnabled());

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (isAdminHostname(window.location.host)) {
      setIsDedicated(true);
    }
  }, []);

  return isDedicated;
}

export function useAdminHref() {
  const isDedicated = useIsDedicatedAdminHost();
  return (path) => toAdminHref(path, isDedicated);
}
