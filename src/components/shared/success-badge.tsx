"use client";

import type { LucideIcon } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";
import { SPRING } from "@/lib/motion";

/**
 * The circular icon badge for a "success moment" (booking confirmed,
 * listing published) — scales in gently on mount. With no `icon` passed it
 * draws a checkmark stroke-by-stroke instead of using a static glyph.
 */
export function SuccessBadge({
  icon: Icon,
  className,
}: {
  icon?: LucideIcon;
  className?: string;
}) {
  const reduced = useReducedMotion();

  return (
    <motion.span
      initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.6 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={reduced ? { duration: 0.01 } : SPRING.gentle}
      className={cn(
        "flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary",
        className,
      )}
    >
      {Icon ? (
        <Icon className="size-6" aria-hidden="true" />
      ) : (
        <svg viewBox="0 0 24 24" className="size-6" fill="none" aria-hidden="true">
          <motion.path
            d="M5 13l4 4L19 7"
            stroke="currentColor"
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={reduced ? { duration: 0.01 } : { duration: 0.4, ease: "easeOut", delay: 0.1 }}
          />
        </svg>
      )}
    </motion.span>
  );
}
