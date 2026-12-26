"use client";

import { useState, type ReactNode } from "react";
import { Check, ChevronDown, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { BottomSheet } from "@/components/shared/bottom-sheet";
import { ChipToggle } from "@/components/shared/chip-toggle";
import { useMediaQuery } from "@/lib/use-media-query";
import { cn } from "@/lib/utils";
import { CATEGORY_OPTIONS, CONNECTOR_OPTIONS, VEHICLE_OPTIONS } from "@/lib/spot-options";
import { PRICE_MAX, type ExploreFilters } from "./types";
import type { ConnectorType, SpotType, VehicleType } from "@/types/database";

function toggleInArray<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

function FilterTrigger({
  label,
  count,
  children,
}: {
  label: string;
  count: number;
  children: ReactNode;
}) {
  const isDesktop = useMediaQuery("(min-width: 640px)");
  const [open, setOpen] = useState(false);

  const trigger = (
    <Button
      variant="outline"
      size="sm"
      className="h-9 shrink-0 gap-1.5 rounded-full"
      aria-label={`${label} filter${count > 0 ? `, ${count} selected` : ""}`}
      aria-expanded={open}
      onClick={() => setOpen(true)}
    >
      {label}
      {count > 0 ? (
        <Badge className="flex h-5 min-w-5 items-center justify-center rounded-full px-1">
          {count}
        </Badge>
      ) : null}
      <ChevronDown className="size-3.5" aria-hidden="true" />
    </Button>
  );

  if (!isDesktop) {
    return (
      <>
        {trigger}
        <BottomSheet open={open} onOpenChange={setOpen} title={label}>
          {children}
        </BottomSheet>
      </>
    );
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent align="start" className="w-64">
        {children}
      </PopoverContent>
    </Popover>
  );
}

function CheckRow({
  label,
  checked,
  onToggle,
}: {
  label: string;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={checked}
      className="flex min-h-10 w-full items-center justify-between rounded-md px-2 text-sm hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
    >
      <span className="text-foreground">{label}</span>
      {checked ? <Check className="size-4 text-primary" aria-hidden="true" /> : null}
    </button>
  );
}

const TYPE_LABELS: Record<SpotType, string> = {
  parking: "Parking",
  charger: "EV charger",
  both: "Parking + charger",
};

export function ExploreFiltersBar({
  filters,
  onChange,
  onClearAll,
  activeCount,
}: {
  filters: ExploreFilters;
  onChange: (patch: Partial<ExploreFilters>) => void;
  onClearAll: () => void;
  activeCount: number;
}) {
  return (
    <div
      className="flex items-center gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      role="group"
      aria-label="Filters"
    >
      <ChipToggle
        selected={filters.availableNow}
        onClick={() => onChange({ availableNow: !filters.availableNow })}
        className={cn(
          "h-9 min-h-9 shrink-0 gap-1.5 rounded-full px-3.5 text-sm font-medium",
          filters.availableNow && "border-accent bg-accent/10 text-accent",
        )}
      >
        <span
          className={cn(
            "size-1.5 rounded-full",
            filters.availableNow ? "bg-accent" : "bg-muted-foreground/40",
          )}
          aria-hidden="true"
        />
        Available now
      </ChipToggle>

      <FilterTrigger label="Type" count={filters.types.length}>
        <p className="px-2 pt-1 pb-1 text-xs font-medium text-muted-foreground">
          Show spots that are
        </p>
        {CATEGORY_OPTIONS.map((option) => (
          <CheckRow
            key={option.value}
            label={TYPE_LABELS[option.value]}
            checked={filters.types.includes(option.value)}
            onToggle={() => onChange({ types: toggleInArray(filters.types, option.value) })}
          />
        ))}
      </FilterTrigger>

      <FilterTrigger label="Connector" count={filters.connectors.length}>
        <p className="px-2 pt-1 pb-1 text-xs font-medium text-muted-foreground">
          Connector type
        </p>
        {CONNECTOR_OPTIONS.map((option) => (
          <CheckRow
            key={option.value}
            label={option.label}
            checked={filters.connectors.includes(option.value)}
            onToggle={() =>
              onChange({ connectors: toggleInArray<ConnectorType>(filters.connectors, option.value) })
            }
          />
        ))}
      </FilterTrigger>

      <FilterTrigger label="Vehicle" count={filters.vehicles.length}>
        <p className="px-2 pt-1 pb-1 text-xs font-medium text-muted-foreground">Vehicle type</p>
        {VEHICLE_OPTIONS.map((option) => (
          <CheckRow
            key={option.value}
            label={option.label}
            checked={filters.vehicles.includes(option.value)}
            onToggle={() =>
              onChange({ vehicles: toggleInArray<VehicleType>(filters.vehicles, option.value) })
            }
          />
        ))}
      </FilterTrigger>

      <FilterTrigger label="Max price" count={filters.maxPrice < PRICE_MAX ? 1 : 0}>
        <div className="space-y-3 px-1 py-1">
          <p className="text-sm font-medium text-foreground">Max price per hour</p>
          <Slider
            min={10}
            max={PRICE_MAX}
            step={10}
            value={[filters.maxPrice]}
            onValueChange={([v]) => onChange({ maxPrice: v })}
            aria-label="Maximum price per hour"
          />
          <p className="text-sm text-muted-foreground">
            Up to ₹{filters.maxPrice}/hr{filters.maxPrice === PRICE_MAX ? " (no limit)" : ""}
          </p>
        </div>
      </FilterTrigger>

      {activeCount > 0 ? (
        <Button
          variant="ghost"
          size="sm"
          className="h-9 shrink-0 gap-1 rounded-full text-muted-foreground"
          onClick={onClearAll}
        >
          <X className="size-3.5" aria-hidden="true" />
          Clear all ({activeCount})
        </Button>
      ) : null}
    </div>
  );
}
