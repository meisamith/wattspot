"use client";

import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import { CONNECTOR_OPTIONS, VEHICLE_OPTIONS } from "@/lib/spot-options";
import { TRANSITION } from "@/lib/motion";
import type { SpotType } from "@/types/database";
import { PRICE_MAX, type ExploreFilters } from "./types";

const TYPE_LABEL: Record<SpotType, string> = {
  parking: "Parking",
  charger: "EV charger",
  both: "Parking + charger",
};

// Human labels for every active filter, including "Available now" (which
// has its own dedicated toggle chip in the filter bar, so it's deliberately
// left out of the removable ActiveFilterChips row below) — used to tell the
// user exactly what's causing an empty result list.
export function describeActiveFilters(filters: ExploreFilters): string[] {
  const labels: string[] = [];
  if (filters.availableNow) labels.push("Available now");
  for (const t of filters.types) labels.push(TYPE_LABEL[t]);
  for (const c of filters.connectors) {
    labels.push(CONNECTOR_OPTIONS.find((o) => o.value === c)?.label ?? c);
  }
  for (const v of filters.vehicles) {
    labels.push(VEHICLE_OPTIONS.find((o) => o.value === v)?.label ?? v);
  }
  if (filters.maxPrice < PRICE_MAX) labels.push(`Up to ₹${filters.maxPrice}/hr`);
  return labels;
}

function Chip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <motion.span
      layout
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={TRANSITION.fast}
      className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full border border-border bg-muted pl-3 pr-1 text-sm text-foreground"
    >
      {label}
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove ${label} filter`}
        className="flex size-6 items-center justify-center rounded-full text-muted-foreground hover:bg-background hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <X className="size-3.5" aria-hidden="true" />
      </button>
    </motion.span>
  );
}

export function ActiveFilterChips({
  filters,
  onChange,
}: {
  filters: ExploreFilters;
  onChange: (patch: Partial<ExploreFilters>) => void;
}) {
  const chips: { key: string; label: string; onRemove: () => void }[] = [];

  for (const t of filters.types) {
    chips.push({
      key: `type-${t}`,
      label: TYPE_LABEL[t],
      onRemove: () => onChange({ types: filters.types.filter((v) => v !== t) }),
    });
  }
  for (const c of filters.connectors) {
    const label = CONNECTOR_OPTIONS.find((o) => o.value === c)?.label ?? c;
    chips.push({
      key: `connector-${c}`,
      label,
      onRemove: () => onChange({ connectors: filters.connectors.filter((v) => v !== c) }),
    });
  }
  for (const v of filters.vehicles) {
    const label = VEHICLE_OPTIONS.find((o) => o.value === v)?.label ?? v;
    chips.push({
      key: `vehicle-${v}`,
      label,
      onRemove: () => onChange({ vehicles: filters.vehicles.filter((val) => val !== v) }),
    });
  }
  if (filters.maxPrice < PRICE_MAX) {
    chips.push({
      key: "maxPrice",
      label: `Up to ₹${filters.maxPrice}/hr`,
      onRemove: () => onChange({ maxPrice: PRICE_MAX }),
    });
  }

  if (chips.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Active filters">
      <AnimatePresence initial={false}>
        {chips.map((chip) => (
          <Chip key={chip.key} label={chip.label} onRemove={chip.onRemove} />
        ))}
      </AnimatePresence>
    </div>
  );
}
