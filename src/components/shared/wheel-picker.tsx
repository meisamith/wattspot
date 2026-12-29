"use client";

import { useCallback, useEffect, useId, useRef } from "react";
import { cn } from "@/lib/utils";

export type WheelOption = { value: string; label: string; disabled?: boolean };

const ITEM_HEIGHT = 44; // matches the app's 44px minimum tap target
const VISIBLE_COUNT = 5; // odd, so one row sits exactly centered
const PADDING = (ITEM_HEIGHT * (VISIBLE_COUNT - 1)) / 2;

function clampIndex(options: WheelOption[], index: number): number {
  return Math.min(Math.max(index, 0), options.length - 1);
}

// The nearest option to `from` that isn't disabled — searching outward in
// both directions — so landing on a booked slot never leaves the wheel
// resting somewhere unselectable.
function nearestEnabledIndex(options: WheelOption[], from: number): number {
  if (options.length === 0) return -1;
  const start = clampIndex(options, from);
  if (!options[start]?.disabled) return start;
  for (let offset = 1; offset < options.length; offset++) {
    const down = start + offset;
    const up = start - offset;
    if (down < options.length && !options[down].disabled) return down;
    if (up >= 0 && !options[up].disabled) return up;
  }
  return start;
}

function adjacentEnabledIndex(options: WheelOption[], from: number, direction: 1 | -1): number {
  for (let i = from + direction; i >= 0 && i < options.length; i += direction) {
    if (!options[i].disabled) return i;
  }
  return from;
}

/**
 * An iPhone-style scrolling wheel: one column of options, the centered row
 * is the selection. Built on native scrolling (CSS scroll-snap) rather than
 * a custom drag implementation, so touch, trackpad, and mouse wheel all
 * work for free, with the browser's own momentum/snap physics. This
 * component's own code only has to: (1) detect which row is centered as
 * the user scrolls (IntersectionObserver watching a thin band across the
 * middle), so callers get a *live* value while scrolling, not just at rest;
 * (2) make sure scrolling never settles on a disabled option; (3) add
 * keyboard support, which native scroll-snap doesn't provide on its own.
 *
 * `options` should be referentially stable (e.g. wrapped in `useMemo` by
 * the caller) — it's an effect dependency that re-subscribes the center
 * -detection observer, which would otherwise re-run on every render.
 */
export function WheelPicker({
  options,
  value,
  onChange,
  ariaLabel,
  className,
}: {
  options: WheelOption[];
  value: string;
  onChange: (value: string) => void;
  ariaLabel: string;
  className?: string;
}) {
  const listRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef(new Map<number, HTMLDivElement>());
  const settleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const liveIndexRef = useRef(-1);
  const instanceId = useId();

  const selectedIndex = options.findIndex((o) => o.value === value);

  const scrollToIndex = useCallback((idx: number, behavior: ScrollBehavior) => {
    listRef.current?.scrollTo({ top: idx * ITEM_HEIGHT, behavior });
  }, []);

  function commit(idx: number) {
    liveIndexRef.current = idx;
    const opt = options[idx];
    if (opt) onChange(opt.value);
  }

  // Keep the wheel in sync when `value` changes from outside (a new date
  // was picked, or Arrive changing reset Leave) — but not while a scroll
  // this component itself started is still settling.
  useEffect(() => {
    if (settleTimer.current) return;
    const idx = options.findIndex((o) => o.value === value);
    if (idx !== -1) scrollToIndex(idx, "auto");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  useEffect(() => {
    const root = listRef.current;
    if (!root) return;
    const entries = Array.from(itemRefs.current.entries());
    const observer = new IntersectionObserver(
      (observed) => {
        for (const entry of observed) {
          if (!entry.isIntersecting) continue;
          const idxAttr = (entry.target as HTMLElement).dataset.index;
          if (idxAttr === undefined) continue;
          const idx = Number(idxAttr);
          if (idx === liveIndexRef.current) continue;
          commit(idx);
        }
      },
      // A thin band across the exact vertical center — an item "intersects"
      // only while it's crossing that line, which is what "centered" means.
      { root, rootMargin: "-48% 0px -48% 0px", threshold: 0 },
    );
    entries.forEach(([, node]) => observer.observe(node));
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [options]);

  function handleScroll() {
    if (settleTimer.current) clearTimeout(settleTimer.current);
    settleTimer.current = setTimeout(() => {
      settleTimer.current = null;
      const el = listRef.current;
      if (!el) return;
      const raw = Math.round(el.scrollTop / ITEM_HEIGHT);
      const idx = nearestEnabledIndex(options, raw);
      if (idx === -1) return;
      scrollToIndex(idx, "smooth");
      commit(idx);
    }, 140);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    const current = clampIndex(options, selectedIndex === -1 ? 0 : selectedIndex);
    let target = current;
    if (e.key === "ArrowDown") target = adjacentEnabledIndex(options, current, 1);
    else if (e.key === "ArrowUp") target = adjacentEnabledIndex(options, current, -1);
    else if (e.key === "Home") target = nearestEnabledIndex(options, 0);
    else if (e.key === "End") target = nearestEnabledIndex(options, options.length - 1);
    else return;
    e.preventDefault();
    if (target === current) return;
    scrollToIndex(target, "smooth");
    commit(target);
  }

  return (
    <div className={cn("relative", className)}>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-1/2 z-0 -translate-y-1/2 rounded-lg bg-muted"
        style={{ height: ITEM_HEIGHT }}
      />
      <div
        ref={listRef}
        role="listbox"
        aria-label={ariaLabel}
        aria-activedescendant={selectedIndex >= 0 ? `${instanceId}-${selectedIndex}` : undefined}
        tabIndex={0}
        onScroll={handleScroll}
        onKeyDown={handleKeyDown}
        className="relative z-10 snap-y snap-mandatory overflow-y-auto overscroll-y-contain outline-none [-ms-overflow-style:none] [scrollbar-width:none] focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-scrollbar]:hidden"
        style={{
          height: ITEM_HEIGHT * VISIBLE_COUNT,
          paddingTop: PADDING,
          paddingBottom: PADDING,
          maskImage: "linear-gradient(to bottom, transparent, black 30%, black 70%, transparent)",
          WebkitMaskImage: "linear-gradient(to bottom, transparent, black 30%, black 70%, transparent)",
        }}
      >
        {options.map((opt, idx) => (
          <div
            key={opt.value}
            id={`${instanceId}-${idx}`}
            ref={(node) => {
              if (node) itemRefs.current.set(idx, node);
              else itemRefs.current.delete(idx);
            }}
            data-index={idx}
            role="option"
            aria-selected={opt.value === value}
            aria-disabled={opt.disabled || undefined}
            onClick={() => {
              if (opt.disabled) return;
              scrollToIndex(idx, "smooth");
              commit(idx);
            }}
            className={cn(
              "flex snap-center items-center justify-center text-base tabular-nums select-none",
              opt.disabled
                ? "cursor-not-allowed text-muted-foreground/40"
                : cn("cursor-pointer", opt.value === value ? "font-semibold text-foreground" : "text-muted-foreground"),
            )}
            style={{ height: ITEM_HEIGHT }}
          >
            {opt.label}
          </div>
        ))}
      </div>
    </div>
  );
}
