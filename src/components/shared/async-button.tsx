"use client";

import { useEffect, useState } from "react";
import type { VariantProps } from "class-variance-authority";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Loader2 } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { SPRING } from "@/lib/motion";

export type AsyncButtonStatus = "idle" | "loading" | "success" | "error";

function CheckmarkDraw() {
  const reduced = useReducedMotion();
  return (
    <svg viewBox="0 0 24 24" className="size-4 shrink-0" fill="none" aria-hidden="true">
      <motion.path
        d="M5 13l4 4L19 7"
        stroke="currentColor"
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={reduced ? { duration: 0.01 } : { duration: 0.3, ease: "easeOut" }}
      />
    </svg>
  );
}

/**
 * A primary async button that morphs in place: label -> spinner (with an
 * optional determinate progress bar) -> drawn checkmark, then the caller
 * flips back to idle or navigates away. Label-length changes animate the
 * button's width smoothly via layout rather than pinning a fixed pixel
 * width (action labels vary in length across call sites).
 */
export function AsyncButton({
  status,
  idleLabel,
  loadingLabel,
  successLabel,
  progress,
  onErrorSettled,
  className,
  variant,
  size,
  disabled,
  type = "button",
  onClick,
}: {
  status: AsyncButtonStatus;
  idleLabel: React.ReactNode;
  loadingLabel?: React.ReactNode;
  successLabel?: React.ReactNode;
  /** 0-100 determinate progress (e.g. a photo upload) shown under the spinner label. */
  progress?: number;
  /** Called once the error shake finishes — use it to reset `status` back to "idle". */
  onErrorSettled?: () => void;
  className?: string;
  variant?: VariantProps<typeof buttonVariants>["variant"];
  size?: VariantProps<typeof buttonVariants>["size"];
  disabled?: boolean;
  type?: "button" | "submit";
  onClick?: () => void;
}) {
  const reduced = useReducedMotion();
  const [shaking, setShaking] = useState(false);

  useEffect(() => {
    if (status !== "error") return;
    setShaking(true);
    const timer = setTimeout(() => {
      setShaking(false);
      onErrorSettled?.();
    }, 420);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  return (
    <motion.div
      layout
      transition={shaking && !reduced ? { duration: 0.4 } : SPRING.gentle}
      animate={shaking && !reduced ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }}
      className={cn("inline-block", className?.includes("w-full") && "w-full")}
    >
      <Button
        type={type}
        variant={variant}
        size={size}
        disabled={disabled || status === "loading" || status === "success"}
        onClick={onClick}
        className={cn("relative isolate overflow-hidden", className)}
      >
        <AnimatePresence mode="popLayout" initial={false}>
          {status === "success" ? (
            <motion.span
              key="success"
              initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="flex items-center gap-1.5"
            >
              <CheckmarkDraw />
              {successLabel ?? idleLabel}
            </motion.span>
          ) : status === "loading" ? (
            <motion.span
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="flex items-center gap-1.5"
            >
              <Loader2 className="size-4 shrink-0 animate-spin" aria-hidden="true" />
              {loadingLabel ?? idleLabel}
            </motion.span>
          ) : (
            <motion.span
              key="idle"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="flex items-center gap-1.5"
            >
              {idleLabel}
            </motion.span>
          )}
        </AnimatePresence>
        {status === "loading" && typeof progress === "number" ? (
          <span
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-0.5 bg-black/10"
          >
            <motion.span
              className="block h-full bg-current opacity-50"
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
              transition={{ duration: 0.2 }}
            />
          </span>
        ) : null}
      </Button>
    </motion.div>
  );
}
