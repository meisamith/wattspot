"use client";

import { useMemo, useState } from "react";
import type { UseFormReturn } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { cn } from "@/lib/utils";
import { DAY_LABELS } from "@/lib/spot-options";
import { hourKey } from "@/features/host/availability-grid";
import type { WizardFormValues } from "@/features/host/types";

const HOURS = Array.from({ length: 24 }, (_, i) => i);

function hourLabel(h: number): string {
  if (h === 0) return "12a";
  if (h === 12) return "12p";
  return h > 12 ? `${h - 12}p` : `${h}a`;
}

function presetKeys(days: number[], startHour: number, endHour: number): string[] {
  const keys: string[] = [];
  for (const day of days) {
    for (let h = startHour; h < endHour; h++) keys.push(hourKey(day, h));
  }
  return keys;
}

const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];
const WEEKDAYS = [1, 2, 3, 4, 5];
const WEEKEND = [0, 6];

type Cell = { day: number; hour: number };

export function StepAvailability({ form }: { form: UseFormReturn<WizardFormValues> }) {
  const {
    setValue,
    watch,
    formState: { errors },
  } = form;
  const availableHours = watch("availableHours");
  const selected = useMemo(() => new Set(availableHours), [availableHours]);

  const [anchor, setAnchor] = useState<Cell | null>(null);
  const [hoverCell, setHoverCell] = useState<Cell | null>(null);
  const [paintOn, setPaintOn] = useState(true);

  function commit(next: Set<string>) {
    setValue("availableHours", Array.from(next), { shouldValidate: true, shouldDirty: true });
  }

  function previewSet(): Set<string> {
    if (!anchor || !hoverCell) return selected;
    const dayLo = Math.min(anchor.day, hoverCell.day);
    const dayHi = Math.max(anchor.day, hoverCell.day);
    const hourLo = Math.min(anchor.hour, hoverCell.hour);
    const hourHi = Math.max(anchor.hour, hoverCell.hour);
    const next = new Set(selected);
    for (let d = dayLo; d <= dayHi; d++) {
      for (let h = hourLo; h <= hourHi; h++) {
        const key = hourKey(d, h);
        if (paintOn) next.add(key);
        else next.delete(key);
      }
    }
    return next;
  }

  function handlePointerDown(day: number, hour: number) {
    const key = hourKey(day, hour);
    setPaintOn(!selected.has(key));
    setAnchor({ day, hour });
    setHoverCell({ day, hour });
  }

  function handlePointerEnter(day: number, hour: number) {
    if (anchor) setHoverCell({ day, hour });
  }

  function endDrag() {
    if (anchor && hoverCell) commit(previewSet());
    setAnchor(null);
    setHoverCell(null);
  }

  function toggleOne(day: number, hour: number) {
    const key = hourKey(day, hour);
    const next = new Set(selected);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    commit(next);
  }

  const displaySet = anchor ? previewSet() : selected;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-foreground">When is it available?</h2>
        <p className="text-sm text-muted-foreground">
          Drag across the hours you&apos;re free — days down the side, hours across the top.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" size="sm" onClick={() => commit(new Set(presetKeys(ALL_DAYS, 9, 21)))}>
          Every day, 9–9
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={() => commit(new Set(presetKeys(WEEKDAYS, 9, 21)))}>
          Weekdays, 9–9
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={() => commit(new Set(presetKeys(WEEKEND, 9, 21)))}>
          Weekends, 9–9
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={() => commit(new Set(presetKeys(ALL_DAYS, 0, 24)))}>
          24/7
        </Button>
        {availableHours.length > 0 ? (
          <Button type="button" variant="ghost" size="sm" onClick={() => commit(new Set())}>
            Clear all
          </Button>
        ) : null}
      </div>

      <div className="overflow-x-auto pb-1">
        <div
          className="inline-block min-w-full touch-none select-none"
          onPointerUp={endDrag}
          onPointerLeave={anchor ? endDrag : undefined}
        >
          <div className="flex pl-10">
            {HOURS.map((h) => (
              <div key={h} className="w-4 shrink-0 text-center text-[9px] text-muted-foreground">
                {h % 6 === 0 ? hourLabel(h) : ""}
              </div>
            ))}
          </div>
          {DAY_LABELS.map((label) => (
            <div key={label.value} className="flex items-center">
              <div className="w-10 shrink-0 text-xs font-medium text-foreground">{label.short}</div>
              {HOURS.map((h) => {
                const key = hourKey(label.value, h);
                const on = displaySet.has(key);
                return (
                  <button
                    key={key}
                    type="button"
                    aria-label={`${label.long} ${hourLabel(h)}`}
                    aria-pressed={on}
                    className={cn(
                      "h-6 w-4 shrink-0 border border-background focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      on ? "bg-primary" : "bg-muted hover:bg-muted-foreground/20",
                    )}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      handlePointerDown(label.value, h);
                    }}
                    onPointerEnter={() => handlePointerEnter(label.value, h)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        toggleOne(label.value, h);
                      }
                    }}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <FieldError errors={[errors.availableHours]} />
    </div>
  );
}
