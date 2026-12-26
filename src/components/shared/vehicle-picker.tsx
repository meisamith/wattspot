"use client";

import { useMemo, useState } from "react";
import { Bike, Car, Check, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { VEHICLES } from "@/lib/vehicles";

export function VehiclePickerList({
  value,
  onChange,
  autoFocus,
}: {
  value: string | null;
  onChange: (id: string) => void;
  autoFocus?: boolean;
}) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return VEHICLES;
    return VEHICLES.filter((v) => v.label.toLowerCase().includes(q));
  }, [query]);

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          autoFocus={autoFocus}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search your vehicle…"
          className="h-11 pl-9"
          aria-label="Search your vehicle"
        />
      </div>
      <div className="max-h-80 space-y-1.5 overflow-y-auto pr-1">
        {filtered.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            Can&apos;t find it? Search for &quot;other&quot; below.
          </p>
        ) : (
          filtered.map((vehicle) => {
            const Icon = vehicle.category === "2W" ? Bike : Car;
            const selected = value === vehicle.id;
            return (
              <button
                key={vehicle.id}
                type="button"
                onClick={() => onChange(vehicle.id)}
                aria-pressed={selected}
                className={cn(
                  "flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-colors",
                  selected ? "border-primary bg-primary/5" : "border-border hover:bg-muted",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                )}
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-foreground">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <span className="flex-1 text-sm font-medium text-foreground">{vehicle.label}</span>
                {selected ? <Check className="size-4 shrink-0 text-primary" aria-hidden="true" /> : null}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
