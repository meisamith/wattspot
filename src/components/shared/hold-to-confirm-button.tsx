"use client";

import { useId, useRef, useState } from "react";
import { motion, useAnimation, useReducedMotion } from "motion/react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { DURATION } from "@/lib/motion";

const DOUBLE_PRESS_MS = 600;

/**
 * Press-and-hold destructive confirm — replaces a plain "Are you sure?"
 * dialog. Works with mouse/touch (pointer events) and keyboard (hold Space
 * or Enter). Screen reader / keyboard users who can't sustain a hold get an
 * instant fallback: pressing Enter twice within 600ms confirms immediately.
 */
export function HoldToConfirmButton({
  label,
  holdingLabel,
  onConfirm,
  holdMs = 700,
  disabled,
  pending,
  className,
  descriptionId,
}: {
  label: string;
  holdingLabel?: string;
  onConfirm: () => void;
  holdMs?: number;
  disabled?: boolean;
  pending?: boolean;
  className?: string;
  descriptionId?: string;
}) {
  const reduced = useReducedMotion();
  const controls = useAnimation();
  const [holding, setHolding] = useState(false);
  const completedRef = useRef(false);
  const generationRef = useRef(0);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastEnterRef = useRef(0);
  const hintId = useId();

  function start() {
    if (disabled || pending || holding) return;
    completedRef.current = false;
    const generation = ++generationRef.current;
    setHolding(true);
    if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(10);

    if (reduced) {
      // Reduced motion: skip the fill animation, just require the hold
      // duration to elapse (no visual progress, instant settle on release).
      timeoutRef.current = setTimeout(() => {
        if (generation !== generationRef.current) return;
        completedRef.current = true;
        setHolding(false);
        onConfirm();
      }, holdMs);
      return;
    }

    controls.start("filled", { duration: holdMs / 1000, ease: "linear" }).then(() => {
      // Interrupting the animation (cancel()) resolves this promise early —
      // only treat it as "held to completion" if nothing cancelled since.
      if (generation !== generationRef.current || completedRef.current) return;
      completedRef.current = true;
      setHolding(false);
      onConfirm();
    });
  }

  function cancel() {
    if (completedRef.current) return;
    generationRef.current += 1;
    setHolding(false);
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    controls.start("empty", { duration: DURATION.fast, ease: "easeOut" });
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key !== " " && e.key !== "Enter") return;
    e.preventDefault();
    if (e.repeat) return;

    if (e.key === "Enter") {
      const now = Date.now();
      if (now - lastEnterRef.current < DOUBLE_PRESS_MS) {
        completedRef.current = true;
        setHolding(false);
        onConfirm();
        return;
      }
      lastEnterRef.current = now;
    }
    start();
  }

  function handleKeyUp(e: React.KeyboardEvent) {
    if (e.key === " " || e.key === "Enter") cancel();
  }

  return (
    <div className="space-y-1.5">
      <button
        type="button"
        disabled={disabled || pending}
        aria-describedby={descriptionId ? `${descriptionId} ${hintId}` : hintId}
        onPointerDown={(e) => {
          e.preventDefault();
          start();
        }}
        onPointerUp={cancel}
        onPointerLeave={cancel}
        onPointerCancel={cancel}
        onKeyDown={handleKeyDown}
        onKeyUp={handleKeyUp}
        className={cn(
          "relative isolate flex h-11 w-full select-none items-center justify-center overflow-hidden rounded-lg border border-destructive/30 bg-destructive/10 text-sm font-medium text-destructive outline-none transition-colors focus-visible:ring-3 focus-visible:ring-destructive/30 disabled:pointer-events-none disabled:opacity-50",
          className,
        )}
      >
        <motion.span
          aria-hidden="true"
          className="absolute inset-y-0 left-0 w-full origin-left bg-destructive/25"
          initial="empty"
          animate={controls}
          variants={{ empty: { scaleX: 0 }, filled: { scaleX: 1 } }}
          style={reduced ? { scaleX: holding ? 1 : 0, transition: `transform ${DURATION.base}s linear` } : undefined}
        />
        <span className="relative z-10 flex items-center gap-1.5">
          {pending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
          {pending ? "Working…" : holding && holdingLabel ? holdingLabel : label}
        </span>
      </button>
      <p id={hintId} className="text-center text-xs text-muted-foreground">
        Press and hold (about a second), or press Enter twice to confirm.
      </p>
    </div>
  );
}
