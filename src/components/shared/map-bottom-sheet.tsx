"use client";

import { useCallback, useEffect, useRef, useState } from "react";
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
  // When set, `peek` becomes exactly the measured topBar+handle/header
  // chrome (no cards at all) and `half` becomes that chrome plus exactly
  // this many pixels of content — enough to fit the row with zero empty
  // space below, instead of an arbitrary vh fraction. `peekPx`/`halfVh` are
  // ignored for a snap once this is provided.
  fitRowHeight,
  onSnapChange,
  // Imperatively snap to this height — e.g. expanding from peek when a map
  // pin gets tapped so its card is actually visible. Paired with
  // `forceSnapToken`: bump the token any time you want this applied again,
  // since passing the same `forceSnap` value twice in a row wouldn't
  // otherwise re-trigger anything (same pattern as this app's `flyToken`).
  forceSnap,
  forceSnapToken,
  topBar,
  header,
  children,
  className,
}: {
  initialSnap?: SheetSnap;
  peekPx?: number;
  halfVh?: number;
  fullVh?: number;
  containerHeight?: number;
  fitRowHeight?: number;
  onSnapChange?: (snap: SheetSnap) => void;
  forceSnap?: SheetSnap;
  forceSnapToken?: number;
  topBar?: React.ReactNode;
  header: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  const dragControls = useDragControls();
  const y = useMotionValue(0);
  const [windowH, setWindowH] = useState(0);
  const [chromeHeight, setChromeHeight] = useState(0);
  const chromeObserverRef = useRef<ResizeObserver | null>(null);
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

  // A callback ref, not a plain ref + one-time effect: this component
  // renders `null` on its very first pass (before `viewportH` is known), so
  // a `useEffect(..., [])` would always observe a still-null ref — it only
  // ever gets one chance to run, and that chance lands before the chrome
  // div exists.
  const setChromeRef = useCallback((el: HTMLDivElement | null) => {
    chromeObserverRef.current?.disconnect();
    chromeObserverRef.current = null;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setChromeHeight(entry.contentRect.height));
    observer.observe(el);
    chromeObserverRef.current = observer;
  }, []);

  const viewportH = containerHeight ?? windowH;
  const sheetHeight = Math.round(viewportH * fullVh) || 1;
  const fitting = fitRowHeight !== undefined;
  const halfVisible = fitting ? chromeHeight + fitRowHeight! : Math.round(viewportH * halfVh);
  const peekVisible = fitting ? chromeHeight || 72 : Math.min(peekPx, Math.max(halfVisible - 24, 72));

  const targets = {
    full: 0,
    half: sheetHeight - halfVisible,
    peek: sheetHeight - peekVisible,
  };

  useEffect(() => {
    if (!viewportH || didInitRef.current) return;
    // When fitting to content, wait for the chrome's *and* the row's real
    // height too — otherwise this fires before either ResizeObserver's
    // first measurement and locks the sheet onto a target computed from a
    // height of 0.
    if (fitting && (!chromeHeight || !fitRowHeight)) return;
    didInitRef.current = true;
    y.set(targets[initialSnap]);
    onSnapChange?.(initialSnap);
    // Only runs once, the moment all the needed measurements are ready.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewportH, fitting, chromeHeight, fitRowHeight]);

  const lastForceTokenRef = useRef(forceSnapToken);
  useEffect(() => {
    if (forceSnapToken === undefined || forceSnapToken === lastForceTokenRef.current) return;
    lastForceTokenRef.current = forceSnapToken;
    if (!didInitRef.current || forceSnap === undefined) return;
    animate(y, targets[forceSnap], { type: "spring", stiffness: 420, damping: 42 });
    onSnapChange?.(forceSnap);
    // Fires only when the token actually changes, not when forceSnap's
    // *value* changes — otherwise requesting the same snap twice in a row
    // (e.g. tapping two different pins while already at "half") wouldn't
    // re-trigger anything the second time.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [forceSnapToken]);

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
      <div ref={setChromeRef} className="shrink-0">
        {topBar}
        <div
          onPointerDown={(e) => dragControls.start(e)}
          className="touch-none cursor-grab pt-3 pb-1 select-none active:cursor-grabbing"
        >
          <div className="mx-auto mb-2.5 h-1.5 w-9 rounded-full bg-border" aria-hidden="true" />
          {header}
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-5">{children}</div>
    </motion.div>
  );
}
