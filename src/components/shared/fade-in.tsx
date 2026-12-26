"use client";

import { forwardRef } from "react";
import { motion, useReducedMotion, type Variants } from "motion/react";
import { TRANSITION } from "@/lib/motion";

const ITEM_VARIANTS: Variants = {
  hidden: { opacity: 0, y: 4 },
  show: { opacity: 1, y: 0, transition: TRANSITION.base },
};

const REDUCED_ITEM_VARIANTS: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: 0.01 } },
};

/**
 * Crossfade-in wrapper for content that just replaced a matching skeleton —
 * opacity + a slight 4px rise. Wrap a list's container in `FadeInStagger`
 * and each item in `FadeInItem` for a 30-50ms staggered reveal.
 */
export function FadeIn({
  children,
  className,
  delayMs = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
}) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduced ? { opacity: 0 } : { opacity: 0, y: 4 }}
      animate={reduced ? { opacity: 1 } : { opacity: 1, y: 0 }}
      transition={reduced ? { duration: 0.01 } : { ...TRANSITION.base, delay: delayMs / 1000 }}
    >
      {children}
    </motion.div>
  );
}

export const FadeInStagger = forwardRef<
  HTMLDivElement,
  { children: React.ReactNode; className?: string; staggerMs?: number }
>(function FadeInStagger({ children, className, staggerMs = 40 }, ref) {
  return (
    <motion.div
      ref={ref}
      className={className}
      initial="hidden"
      animate="show"
      variants={{ show: { transition: { staggerChildren: staggerMs / 1000 } } }}
    >
      {children}
    </motion.div>
  );
});

export function FadeInItem({ children, className }: { children: React.ReactNode; className?: string }) {
  const reduced = useReducedMotion();
  return (
    <motion.div className={className} variants={reduced ? REDUCED_ITEM_VARIANTS : ITEM_VARIANTS}>
      {children}
    </motion.div>
  );
}

/** Same staggered reveal as FadeInStagger/FadeInItem, but triggered once
 * when scrolled into view rather than on mount — for below-the-fold
 * landing sections. */
export function ScrollStagger({
  children,
  className,
  staggerMs = 50,
}: {
  children: React.ReactNode;
  className?: string;
  staggerMs?: number;
}) {
  return (
    <motion.div
      className={className}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: "-60px" }}
      variants={{ show: { transition: { staggerChildren: staggerMs / 1000 } } }}
    >
      {children}
    </motion.div>
  );
}

export function ScrollItem({ children, className }: { children: React.ReactNode; className?: string }) {
  const reduced = useReducedMotion();
  return (
    <motion.div className={className} variants={reduced ? REDUCED_ITEM_VARIANTS : ITEM_VARIANTS}>
      {children}
    </motion.div>
  );
}
