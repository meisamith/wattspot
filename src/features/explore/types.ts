import type { ConnectorType, SpotType, VehicleType } from "@/types/database";

export type SortOption = "nearest" | "cheapest" | "top_rated";

export type ExploreFilters = {
  types: SpotType[];
  connectors: ConnectorType[];
  vehicles: VehicleType[];
  maxPrice: number;
  availableNow: boolean;
  sort: SortOption;
};

export const PRICE_MAX = 200;

export const DEFAULT_FILTERS: ExploreFilters = {
  types: [],
  connectors: [],
  vehicles: [],
  maxPrice: PRICE_MAX,
  availableNow: false,
  sort: "top_rated",
};

export const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: "nearest", label: "Nearest" },
  { value: "cheapest", label: "Cheapest" },
  { value: "top_rated", label: "Top rated" },
];
