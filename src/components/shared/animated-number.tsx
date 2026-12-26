"use client";

import { useEffect, useRef } from "react";
import { animate, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

const defaultFormat = (n: number) => Math.round(n).toLocaleString("en-IN");

/**
 * Ticks a displayed number smoothly from its previous value to the next
 * (e.g. a price or total recalculating as duration/time changes). Snaps
 * instantly under prefers-reduced-motion.
 */
export function AnimatedNumber({
  value,
  format = defaultFormat,
  className,
}: {
  value: number;
  format?: (n: number) => string;
  className?: string;
}) {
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
        if (spanRef.current) spanRef.current.textContent = format(v);
      },
    });
    prevRef.current = value;
    return () => controls.stop();
  }, [value, reduced, format]);

  return (
    <span ref={spanRef} className={cn("tabular-nums", className)}>
      {format(value)}
    </span>
  );
}
