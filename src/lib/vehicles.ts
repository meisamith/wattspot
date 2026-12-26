// A small static catalog of common Indian EVs/bikes so the app can ask "what
// do you drive?" once and never ask about connectors again — every spot can
// be checked against the driver's actual vehicle instead.
import type { ConnectorType, SpotRow, VehicleType } from "@/types/database";

export type VehicleProfile = {
  id: string;
  label: string;
  /** Shorter form for inline copy, e.g. "Fits your {shortLabel}". */
  shortLabel: string;
  category: VehicleType;
  connector: ConnectorType | null;
  /** Usable battery capacity in kWh — null for the non-EV fallback. */
  batteryKwh: number | null;
  /** Manufacturer-claimed range in km at full charge — null for the non-EV fallback. */
  rangeKm: number | null;
  /** Realistic max AC charging power the vehicle can draw, in kW. */
  maxAcKw: number | null;
};

export const OTHER_VEHICLE_ID = "other-petrol";

export const VEHICLES: VehicleProfile[] = [
  { id: "tata-nexon-ev", label: "Tata Nexon EV", shortLabel: "Nexon EV", category: "4W", connector: "CCS2", batteryKwh: 40.5, rangeKm: 325, maxAcKw: 7.2 },
  { id: "tata-tiago-ev", label: "Tata Tiago EV", shortLabel: "Tiago EV", category: "4W", connector: "CCS2", batteryKwh: 24, rangeKm: 250, maxAcKw: 3.3 },
  { id: "tata-punch-ev", label: "Tata Punch EV", shortLabel: "Punch EV", category: "4W", connector: "CCS2", batteryKwh: 35, rangeKm: 315, maxAcKw: 7.2 },
  { id: "mg-zs-ev", label: "MG ZS EV", shortLabel: "ZS EV", category: "4W", connector: "CCS2", batteryKwh: 50.3, rangeKm: 461, maxAcKw: 7.4 },
  { id: "mg-comet-ev", label: "MG Comet EV", shortLabel: "Comet EV", category: "4W", connector: "CCS2", batteryKwh: 17.3, rangeKm: 230, maxAcKw: 3.3 },
  { id: "mahindra-xuv400", label: "Mahindra XUV400", shortLabel: "XUV400", category: "4W", connector: "CCS2", batteryKwh: 39.4, rangeKm: 375, maxAcKw: 7.2 },
  { id: "hyundai-kona-electric", label: "Hyundai Kona Electric", shortLabel: "Kona Electric", category: "4W", connector: "CCS2", batteryKwh: 39.2, rangeKm: 452, maxAcKw: 7.2 },
  { id: "byd-atto-3", label: "BYD Atto 3", shortLabel: "Atto 3", category: "4W", connector: "CCS2", batteryKwh: 60.5, rangeKm: 521, maxAcKw: 7 },
  { id: "ather-450", label: "Ather 450", shortLabel: "Ather 450", category: "2W", connector: "Bharat AC-001", batteryKwh: 2.9, rangeKm: 105, maxAcKw: 0.9 },
  { id: "ola-s1", label: "Ola S1", shortLabel: "Ola S1", category: "2W", connector: "15A socket", batteryKwh: 3.97, rangeKm: 151, maxAcKw: 0.75 },
  { id: "tvs-iqube", label: "TVS iQube", shortLabel: "TVS iQube", category: "2W", connector: "Bharat AC-001", batteryKwh: 3.04, rangeKm: 100, maxAcKw: 0.65 },
  { id: OTHER_VEHICLE_ID, label: "Other / petrol car", shortLabel: "vehicle", category: "4W", connector: null, batteryKwh: null, rangeKm: null, maxAcKw: null },
];

export function findVehicle(id: string | null | undefined): VehicleProfile | null {
  if (!id) return null;
  return VEHICLES.find((v) => v.id === id) ?? null;
}

/** Whether this is a real, known EV we can show model-specific copy for. */
export function isKnownEv(vehicle: VehicleProfile | null): vehicle is VehicleProfile {
  return !!vehicle && vehicle.id !== OTHER_VEHICLE_ID;
}

/** Can this vehicle actually use this spot — park there, and charge there if it's a charger? */
export function vehicleFitsSpot(vehicle: VehicleProfile, spot: SpotRow): boolean {
  if (!spot.vehicle_types.includes(vehicle.category)) return false;
  if (spot.spot_type === "parking") return true;
  if (!vehicle.connector) return false;
  return spot.connector_types.includes(vehicle.connector);
}

/**
 * Roughly how much range an hour (or `hours`) at this spot adds, in km.
 * Returns null when the estimate wouldn't mean anything (parking-only spot,
 * no known battery/range data, or the vehicle's plug isn't supported here).
 */
export function estimateChargeAddedKm(
  vehicle: VehicleProfile,
  spot: SpotRow,
  hours: number,
): number | null {
  if (spot.spot_type === "parking") return null;
  if (!vehicle.connector || !vehicle.maxAcKw || !vehicle.batteryKwh || !vehicle.rangeKm) return null;
  if (!spot.power_kw || !spot.connector_types.includes(vehicle.connector)) return null;

  const effectiveKw = Math.min(spot.power_kw, vehicle.maxAcKw);
  const kmPerKwh = vehicle.rangeKm / vehicle.batteryKwh;
  const addedKm = effectiveKw * hours * kmPerKwh;
  return Math.max(5, Math.round(addedKm / 5) * 5);
}
