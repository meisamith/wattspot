import { windowsToHours } from "@/features/host/availability-grid";
import type { WizardFormValues } from "@/features/host/types";
import type { AvailabilityRow, SpotRow } from "@/types/database";

export function pathFromPublicUrl(url: string, bucket: string): string {
  const marker = `/object/public/${bucket}/`;
  const idx = url.indexOf(marker);
  return idx >= 0 ? url.slice(idx + marker.length) : url;
}

export function spotToWizardValues(
  spot: SpotRow,
  availability: AvailabilityRow[],
): WizardFormValues {
  const availableHours = windowsToHours(availability);

  return {
    category: spot.spot_type,
    title: spot.title,
    locality: spot.locality ?? "",
    city: spot.city,
    lat: spot.lat,
    lng: spot.lng,
    vehicleTypes: spot.vehicle_types,
    covered: spot.covered,
    slots: spot.slots,
    sizeNotes: spot.size_notes ?? "",
    connectorTypes: spot.connector_types,
    powerKw: spot.power_kw,
    amenities: spot.amenities,
    pricePerHour: spot.price_per_hour,
    rules: spot.rules ?? "",
    arrivalNotes: spot.arrival_notes ?? "",
    availableHours,
    photos: spot.photos.map((url) => ({ url, path: pathFromPublicUrl(url, "spot-photos") })),
  };
}
