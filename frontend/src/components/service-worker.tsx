"use client";

import { useEffect } from "react";

/** Registers the offline fallback worker (public/sw.js). Production only, so it never interferes with `next dev`. */
export function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    // Optional extra: the app works the same without it.
    navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).catch(() => {});
  }, []);
  return null;
}
