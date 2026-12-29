"use client";

import { useEffect, useRef, useState } from "react";
import { animate, motion, useDragControls, useMotionValue, type PanInfo } from "motion/react";
import { cn } from "@/lib/utils";

export type SheetSnap = "peek" | "half" | "full";

/**
 * A Google-Maps-style bottom sheet that drags between three heights (peek /
 * half / full) over a full-bleed map, without ever panning the map itself —
 * the drag gesture is captured by this sheet (via its handle) and only ever
 * moves its own `y` transform, never bubbling down to the Leaflet container
 * underneath.
 */
export function MapBottomSheet({
  initialSnap = "peek",
  peekPx = 172,
  halfVh = 0.5,
  fullVh = 0.9,
  // Pixel height of the sheet's actual containing block (its nearest
  // positioned ancestor). Pass this whenever that ancestor is shorter than
  // the raw viewport (e.g. a header-reduced `100dvh` section) — without it,
  // this falls back to `window.innerHeight`, which is only correct when the
  // sheet's container really does span the full window.
  containerHeight,
  onSnapChange,
  header,
  children,
  className,
}: {
  initialSnap?: SheetSnap;
  peekPx?: number;
  halfVh?: number;
  fullVh?: number;
  containerHeight?: number;
  onSnapChange?: (snap: SheetSnap) => void;
  header: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  const dragControls = useDragControls();
  const y = useMotionValue(0);
  const [windowH, setWindowH] = useState(0);
  const didInitRef = useRef(false);

  useEffect(() => {
    if (containerHeight !== undefined) return;
    function measure() {
      setWindowH(window.innerHeight);
    }
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [containerHeight]);

  const viewportH = containerHeight ?? windowH;
  const sheetHeight = Math.round(viewportH * fullVh) || 1;
  const halfVisible = Math.round(viewportH * halfVh);
  const peekVisible = Math.min(peekPx, Math.max(halfVisible - 24, 72));

  const targets = {
    full: 0,
    half: sheetHeight - halfVisible,
    peek: sheetHeight - peekVisible,
  };

  useEffect(() => {
    if (!viewportH || didInitRef.current) return;
    didInitRef.current = true;
    y.set(targets[initialSnap]);
    onSnapChange?.(initialSnap);
    // Only runs once, the moment the container height is first known.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewportH]);

  function handleDragEnd(_event: PointerEvent | MouseEvent | TouchEvent, info: PanInfo) {
    const projected = y.get() + info.velocity.y * 0.2;
    const candidates: { snap: SheetSnap; value: number }[] = [
      { snap: "full", value: targets.full },
      { snap: "half", value: targets.half },
      { snap: "peek", value: targets.peek },
    ];
    const nearest = candidates.reduce((best, candidate) =>
      Math.abs(candidate.value - projected) < Math.abs(best.value - projected) ? candidate : best,
    );
    animate(y, nearest.value, { type: "spring", stiffness: 420, damping: 42 });
    onSnapChange?.(nearest.snap);
  }

  if (!viewportH) return null;

  return (
    <motion.div
      style={{ y, height: sheetHeight }}
      drag="y"
      dragControls={dragControls}
      dragListener={false}
      dragConstraints={{ top: targets.full, bottom: targets.peek }}
      dragElastic={0.06}
      onDragEnd={handleDragEnd}
      className={cn(
        "absolute inset-x-0 bottom-0 z-20 flex flex-col overflow-hidden rounded-t-3xl bg-background shadow-[0_-16px_40px_-10px_rgba(0,0,0,0.15)]",
        className,
      )}
    >
      <div
        onPointerDown={(e) => dragControls.start(e)}
        className="shrink-0 touch-none cursor-grab pt-3 pb-1 select-none active:cursor-grabbing"
      >
        <div className="mx-auto mb-2.5 h-1.5 w-9 rounded-full bg-border" aria-hidden="true" />
        {header}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-5">{children}</div>
    </motion.div>
  );
}
