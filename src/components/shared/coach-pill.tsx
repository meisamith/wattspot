"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Hand } from "lucide-react";
import { cn } from "@/lib/utils";
import { TRANSITION } from "@/lib/motion";

function hasSeen(id: string): boolean {
  try {
    return localStorage.getItem(`wattspot:coach:${id}`) === "1";
  } catch {
    return false;
  }
}

function markSeen(id: string) {
  try {
    localStorage.setItem(`wattspot:coach:${id}`, "1");
  } catch {
    // Private browsing / storage disabled — the pill will just reappear
    // next visit, which is a harmless fallback.
  }
}

/**
 * A one-time floating coach mark: "Tap a pin to preview a spot" etc. Shown
 * once per `id` (tracked in localStorage), only after the page has settled,
 * and dismissed on tap, on any change to `dismissOn`, or after a timeout.
 * Position it by passing absolute/relative placement classes via `className`
 * from a `relative`-positioned parent — keep it clear of sticky bars and the
 * feedback button.
 */
export function CoachPill({
  id,
  text,
  className,
  settleDelayMs = 600,
  autoDismissMs = 6000,
  dismissOn,
  active = true,
}: {
  id: string;
  text: string;
  className?: string;
  settleDelayMs?: number;
  autoDismissMs?: number;
  dismissOn?: unknown;
  /** Set false while the pointed-at element isn't actually visible (e.g. a
   * different tab/view is showing) so the settle timer doesn't quietly mark
   * this pill "seen" before the user ever saw it. */
  active?: boolean;
}) {
  const reduced = useReducedMotion();
  const [visible, setVisible] = useState(false);
  const [mounted, setMounted] = useState(false);
  const dismissOnRef = useRef(dismissOn);

  useEffect(() => {
    setMounted(true);
    if (!active || hasSeen(id)) return;
    const showTimer = setTimeout(() => setVisible(true), settleDelayMs);
    return () => clearTimeout(showTimer);
  }, [id, settleDelayMs, active]);

  useEffect(() => {
    if (!active) setVisible(false);
  }, [active]);

  useEffect(() => {
    if (!visible) return;
    const dismissTimer = setTimeout(dismiss, autoDismissMs);
    return () => clearTimeout(dismissTimer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, autoDismissMs]);

  useEffect(() => {
    if (dismissOnRef.current !== dismissOn) {
      dismissOnRef.current = dismissOn;
      if (visible) dismiss();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dismissOn]);

  function dismiss() {
    setVisible(false);
    markSeen(id);
  }

  if (!mounted) return null;

  return (
    <AnimatePresence>
      {visible ? (
        <motion.button
          type="button"
          role="status"
          initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.9, y: 4 }}
          animate={reduced ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.9, y: 4 }}
          transition={TRANSITION.fast}
          onClick={dismiss}
          className={cn(
            "pointer-events-auto z-30 flex max-w-56 items-center gap-1.5 rounded-full bg-foreground px-3 py-2 text-left text-xs font-medium text-background shadow-lg",
            className,
          )}
        >
          <Hand className="size-3.5 shrink-0 -rotate-12" aria-hidden="true" />
          {text}
        </motion.button>
      ) : null}
    </AnimatePresence>
  );
}
