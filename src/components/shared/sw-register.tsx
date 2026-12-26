"use client";

import { useEffect } from "react";

/** Registers the basic service worker so Chrome/Android treats the app as
 * installable ("Add to Home Screen"). No UI — side effect only. */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }
  }, []);

  return null;
}
