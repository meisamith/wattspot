"use client";

import { useEffect, useRef } from "react";
import { animate, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";
import { formatRupees } from "@/lib/money";

// Keyed by name rather than accepting a formatter function directly — a
// function prop can't cross a Server Component -> Client Component boundary
// (React has to serialize props for that trip, and functions aren't
// serializable), so any Server Component rendering this with a real
// function reference crashes in production with "Functions cannot be
// passed directly to Client Components." A plain string key is always
// serializable, and the actual formatter only ever needs to exist here,
// where this component is already a client component.
const FORMATTERS = {
  default: (n: number) => Math.round(n).toLocaleString("en-IN"),
  rupees: formatRupees,
} satisfies Record<string, (n: number) => string>;

/**
 * Ticks a displayed number smoothly from its previous value to the next
 * (e.g. a price or total recalculating as duration/time changes). Snaps
 * instantly under prefers-reduced-motion.
 */
export function AnimatedNumber({
  value,
  format = "default",
  className,
}: {
  value: number;
  format?: keyof typeof FORMATTERS;
  className?: string;
}) {
  const formatFn = FORMATTERS[format];
  const reduced = useReducedMotion();
  const spanRef = useRef<HTMLSpanElement>(null);
  const prevRef = useRef(value);

  useEffect(() => {
    if (reduced) {
      prevRef.current = value;
      return;
    }
    const controls = animate(prevRef.current, value, {
      duration: 0.3,
      ease: [0.16, 1, 0.3, 1],
      onUpdate(v) {
        if (spanRef.current) spanRef.current.textContent = formatFn(v);
      },
    });
    prevRef.current = value;
    return () => controls.stop();
  }, [value, reduced, formatFn]);

  return (
    <span ref={spanRef} className={cn("tabular-nums", className)}>
      {formatFn(value)}
    </span>
  );
}
