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
const EASE_OUT = [0.16, 1, 0.3, 1] as const;

export const SPRING = {
  gentle: { type: "spring", stiffness: 300, damping: 30, mass: 0.8 },
  snappy: { type: "spring", stiffness: 420, damping: 32, mass: 0.6 },
} as const satisfies Record<string, Transition>;

export const TRANSITION = {
  fast: { duration: DURATION.fast, ease: EASE_OUT },
  base: { duration: DURATION.base, ease: EASE_OUT },
  slow: { duration: DURATION.slow, ease: EASE_OUT },
} as const satisfies Record<string, Transition>;
