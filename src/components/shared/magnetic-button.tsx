"use client";

import { useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { SPRING } from "@/lib/motion";

const MAX_PULL = 8;

/**
 * Wraps a single interactive child (typically a Button) with a subtle
 * magnetic pull toward the cursor on pointer-fine devices only — touch
 * screens and prefers-reduced-motion both get a plain, static child.
 */
export function MagneticButton({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [canHover, setCanHover] = useState(false);

  function handleMouseMove(e: React.MouseEvent) {
    if (reduced) return;
    const el = ref.current;
    if (!el) return;
    if (!canHover) {
      // Lazily detect pointer-fine on first interaction rather than on every
      // render — matchMedia only needs to run once per mount.
      const isFine = window.matchMedia?.("(pointer: fine)").matches ?? false;
      setCanHover(isFine);
      if (!isFine) return;
    }
    const rect = el.getBoundingClientRect();
    const relX = (e.clientX - rect.left - rect.width / 2) / (rect.width / 2);
    const relY = (e.clientY - rect.top - rect.height / 2) / (rect.height / 2);
    setOffset({ x: relX * MAX_PULL, y: relY * MAX_PULL });
  }

  function handleMouseLeave() {
    setOffset({ x: 0, y: 0 });
  }

  return (
    <motion.div
      ref={ref}
      className={className}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      animate={reduced ? undefined : { x: offset.x, y: offset.y }}
      transition={SPRING.gentle}
    >
      {children}
    </motion.div>
  );
}
