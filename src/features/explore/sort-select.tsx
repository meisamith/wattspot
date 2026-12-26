"use client";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SORT_OPTIONS, type SortOption } from "./types";

export function SortSelect({
  value,
  onChange,
  nearestDisabled,
}: {
  value: SortOption;
  onChange: (value: SortOption) => void;
  nearestDisabled: boolean;
}) {
  return (
    <Select value={value} onValueChange={(v) => onChange(v as SortOption)}>
      <SelectTrigger aria-label="Sort spots" className="h-9 w-[150px]">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {SORT_OPTIONS.map((option) => (
          <SelectItem
            key={option.value}
            value={option.value}
            disabled={option.value === "nearest" && nearestDisabled}
          >
            {option.label}
            {option.value === "nearest" && nearestDisabled ? " (needs location)" : ""}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
