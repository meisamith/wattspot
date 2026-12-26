"use client";

import { useEffect, useState } from "react";
import { WifiOff } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { TRANSITION } from "@/lib/motion";

/** A sticky bar under the navbar when the network drops — reads
 * navigator.onLine plus the online/offline window events. */
export function OfflineBanner() {
  const [online, setOnline] = useState(true);

  useEffect(() => {
    setOnline(navigator.onLine);
    const goOnline = () => setOnline(true);
    const goOffline = () => setOnline(false);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, []);

  return (
    <AnimatePresence>
      {!online ? (
        <motion.div
          role="status"
          initial={{ y: -40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -40, opacity: 0 }}
          transition={TRANSITION.base}
          className="sticky top-16 z-40 flex items-center justify-center gap-2 bg-warning px-4 py-2 text-center text-sm font-medium text-warning-foreground"
        >
          <WifiOff className="size-4 shrink-0" aria-hidden="true" />
          You&apos;re offline — some things may not work until you reconnect.
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
