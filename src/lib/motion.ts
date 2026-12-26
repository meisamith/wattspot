// Shared motion tokens — durations, easings and springs used by every
// micro-interaction in the app. Keep all tuning in one place so the feel
// stays consistent; see CLAUDE.md's UX standards for the house rules
// (150-300ms, ease-out/gentle spring, transform+opacity only).
import type { Transition } from "motion/react";

export const DURATION = {
  fast: 0.15,
  base: 0.2,
  slow: 0.3,
} as const;

// cubic-bezier ease-out — quick start, gentle settle.
export const EASE_OUT = [0.16, 1, 0.3, 1] as const;

export const SPRING = {
  gentle: { type: "spring", stiffness: 300, damping: 30, mass: 0.8 },
  snappy: { type: "spring", stiffness: 420, damping: 32, mass: 0.6 },
} as const satisfies Record<string, Transition>;

export const TRANSITION = {
  fast: { duration: DURATION.fast, ease: EASE_OUT },
  base: { duration: DURATION.base, ease: EASE_OUT },
  slow: { duration: DURATION.slow, ease: EASE_OUT },
} as const satisfies Record<string, Transition>;

// A transition that collapses to a plain opacity fade for
// prefers-reduced-motion — pass the result of useReducedMotion() in.
export function withReducedMotion(reduced: boolean, transition: Transition): Transition {
  return reduced ? { duration: 0.01 } : transition;
}

// Fade + slight rise — the default "content has arrived" entrance used by
// skeleton-to-content crossfades and staggered list/section reveals.
export const FADE_RISE = {
  initial: { opacity: 0, y: 4 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: 4 },
} as const;

export function staggerChildren(staggerMs: number, delayMs = 0) {
  return {
    animate: {
      transition: { staggerChildren: staggerMs / 1000, delayChildren: delayMs / 1000 },
    },
  } as const;
}

// Origin-aware popover/menu scale-fade — mirrors the Radix transform-origin
// vars already used by the CSS-driven shadcn dropdown/popover/tooltip, for
// the handful of motion-driven menus (e.g. the nav search panel).
export const POPOVER_SCALE = {
  initial: { opacity: 0, scale: 0.96 },
  animate: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 0.96 },
} as const;
