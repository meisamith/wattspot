import type { ConnectorType, SpotType, VehicleType } from "@/types/database";
import { DEFAULT_FILTERS, PRICE_MAX, type ExploreFilters, type SortOption } from "./types";

const SPOT_TYPES: SpotType[] = ["parking", "charger", "both"];
const CONNECTOR_TYPES: ConnectorType[] = [
  "CCS2",
  "Type 2",
  "Bharat AC-001",
  "15A socket",
  "CHAdeMO",
];
const VEHICLE_TYPES: VehicleType[] = ["2W", "4W"];
const SORT_VALUES: SortOption[] = ["nearest", "cheapest", "top_rated"];

function parseList<T extends string>(value: string | null, allowed: T[]): T[] {
  if (!value) return [];
  const set = new Set(allowed);
  return value
    .split(",")
    .map((v) => v.trim())
    .filter((v): v is T => set.has(v as T));
}

export function parseFilters(searchParams: URLSearchParams): ExploreFilters {
  const maxPriceRaw = Number(searchParams.get("maxPrice"));
  const sortRaw = searchParams.get("sort");

  return {
    types: parseList(searchParams.get("type"), SPOT_TYPES),
    connectors: parseList(searchParams.get("connector"), CONNECTOR_TYPES),
    vehicles: parseList(searchParams.get("vehicle"), VEHICLE_TYPES),
    maxPrice:
      Number.isFinite(maxPriceRaw) && maxPriceRaw > 0 && maxPriceRaw <= PRICE_MAX
        ? maxPriceRaw
        : DEFAULT_FILTERS.maxPrice,
    availableNow: searchParams.get("now") === "1",
    sort: SORT_VALUES.includes(sortRaw as SortOption) ? (sortRaw as SortOption) : DEFAULT_FILTERS.sort,
  };
}

export function filtersToSearchParams(filters: ExploreFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.types.length > 0) params.set("type", filters.types.join(","));
  if (filters.connectors.length > 0) params.set("connector", filters.connectors.join(","));
  if (filters.vehicles.length > 0) params.set("vehicle", filters.vehicles.join(","));
  if (filters.maxPrice < PRICE_MAX) params.set("maxPrice", String(filters.maxPrice));
  if (filters.availableNow) params.set("now", "1");
  if (filters.sort !== DEFAULT_FILTERS.sort) params.set("sort", filters.sort);
  return params;
}

export function countActiveFilters(filters: ExploreFilters): number {
  let count = 0;
  if (filters.types.length > 0) count += 1;
  if (filters.connectors.length > 0) count += 1;
  if (filters.vehicles.length > 0) count += 1;
  if (filters.maxPrice < PRICE_MAX) count += 1;
  if (filters.availableNow) count += 1;
  return count;
}
