"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { formatRupees } from "@/lib/money";
import type { EarningsPoint } from "./dashboard";

const WIDTH = 600;
const HEIGHT = 160;
const MARGIN_LEFT = 38;
const BAR_GAP = 2;
const GRID_FRACTIONS = [0, 0.5, 1];

// Manual Indian-style grouping (no `Intl`/`toLocaleString`) — the axis labels
// render inside a client component that's also present in the server HTML,
// and ICU grouping can differ by Node/browser version for the same number,
// which would trip the same hydration mismatch the date labels had.
function formatAxisAmount(amount: number): string {
  const rounded = Math.max(0, Math.round(amount));
  const digits = String(rounded);
  if (digits.length <= 3) return digits;
  const lastThree = digits.slice(-3);
  const rest = digits.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d)$)/g, ",");
  return `${rest},${lastThree}`;
}

export function EarningsChart({ points }: { points: EarningsPoint[] }) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const max = Math.max(1, ...points.map((p) => p.amount));
  const plotWidth = WIDTH - MARGIN_LEFT;
  const barWidth = plotWidth / points.length - BAR_GAP;

  const active = activeIndex !== null ? points[activeIndex] : null;
  const activeBarHeight = active ? Math.max(1, (active.amount / max) * (HEIGHT - 4)) : 0;
  const activeX = activeIndex !== null ? MARGIN_LEFT + activeIndex * (barWidth + BAR_GAP) + barWidth / 2 : 0;
  const activeTopY = HEIGHT - activeBarHeight;

  function clearActive(index: number) {
    setActiveIndex((current) => (current === index ? null : current));
  }

  return (
    <div className="space-y-2">
      <div className="relative">
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          className="h-40 w-full overflow-visible"
          role="img"
          aria-label={`Daily earnings for the last ${points.length} days, peaking at ₹${formatRupees(max)}`}
        >
          {GRID_FRACTIONS.map((f) => {
            const y = HEIGHT - f * (HEIGHT - 4) - 2;
            return (
              <line
                key={`grid-${f}`}
                x1={MARGIN_LEFT}
                x2={WIDTH}
                y1={y}
                y2={y}
                className="stroke-foreground/10"
                strokeWidth={1}
              />
            );
          })}
          {GRID_FRACTIONS.map((f) => {
            const y = HEIGHT - f * (HEIGHT - 4) - 2;
            return (
              <text
                key={`label-${f}`}
                x={MARGIN_LEFT - 6}
                y={y}
                dy="0.32em"
                textAnchor="end"
                className="fill-muted-foreground text-[9px] tabular-nums"
              >
                ₹{formatAxisAmount(f * max)}
              </text>
            );
          })}
          {points.map((p, i) => {
            const barHeight = Math.max(1, (p.amount / max) * (HEIGHT - 4));
            const x = MARGIN_LEFT + i * (barWidth + BAR_GAP);
            const isActive = activeIndex === i;
            return (
              <rect
                key={p.dateKey}
                x={x}
                y={HEIGHT - barHeight}
                width={barWidth}
                height={barHeight}
                rx={2}
                tabIndex={0}
                role="img"
                aria-label={`${p.label}: ₹${formatRupees(p.amount)}`}
                className={cn("cursor-pointer fill-primary transition-opacity duration-150", isActive && "opacity-80")}
                onMouseEnter={() => setActiveIndex(i)}
                onMouseLeave={() => clearActive(i)}
                onFocus={() => setActiveIndex(i)}
                onBlur={() => clearActive(i)}
              />
            );
          })}
        </svg>

        {active ? (
          <div
            className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-[calc(100%+8px)] rounded-md border border-border bg-popover px-2.5 py-1.5 text-xs whitespace-nowrap text-popover-foreground shadow-md"
            style={{ left: `${(activeX / WIDTH) * 100}%`, top: `${(activeTopY / HEIGHT) * 100}%` }}
          >
            <p className="text-muted-foreground">{active.label}</p>
            <p className="font-semibold tabular-nums text-foreground">₹{formatRupees(active.amount)}</p>
          </div>
        ) : null}
      </div>

      <div className="flex justify-between text-xs text-muted-foreground" style={{ paddingLeft: `${(MARGIN_LEFT / WIDTH) * 100}%` }}>
        <span>{points[0]?.label}</span>
        <span>{points[points.length - 1]?.label}</span>
      </div>

      <table className="sr-only">
        <caption>Daily earnings for the last {points.length} days</caption>
        <thead>
          <tr>
            <th>Date</th>
            <th>Earnings</th>
          </tr>
        </thead>
        <tbody>
          {points.map((p) => (
            <tr key={p.dateKey}>
              <td>{p.label}</td>
              <td>₹{formatRupees(p.amount)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
