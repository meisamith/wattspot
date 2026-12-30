import { MapPin, BatteryCharging, Layers } from "lucide-react";
import type { ConnectorType, VehicleType } from "@/types/database";
import { PLATFORM_FEE_RATE } from "@/lib/money";

export const CATEGORY_OPTIONS: {
  value: "parking" | "charger" | "both";
  icon: typeof MapPin;
  title: string;
  description: string;
}[] = [
  {
    value: "parking",
    icon: MapPin,
    title: "Parking only",
    description: "A spare spot for cars or two-wheelers.",
  },
  {
    value: "charger",
    icon: BatteryCharging,
    title: "EV charger only",
    description: "A charging point, with or without parking.",
  },
  {
    value: "both",
    icon: Layers,
    title: "Parking + charger",
    description: "A spot that also has an EV charger.",
  },
];

export const VEHICLE_OPTIONS: { value: VehicleType; label: string }[] = [
  { value: "2W", label: "2-wheeler" },
  { value: "4W", label: "4-wheeler" },
];

export const CONNECTOR_OPTIONS: { value: ConnectorType; label: string; help: string }[] = [
  {
    value: "CCS2",
    label: "CCS2",
    help: "A fast-charging plug used by most new electric cars in India.",
  },
  {
    value: "Type 2",
    label: "Type 2",
    help: "A common AC charging plug for electric cars — slower than CCS2.",
  },
  {
    value: "Bharat AC-001",
    label: "Bharat AC-001",
    help: "India's standard AC charging plug for electric cars and vans.",
  },
  {
    value: "15A socket",
    label: "15A home socket",
    help: "A regular high-power home socket — works with the charger cable that comes with most EVs.",
  },
  {
    value: "CHAdeMO",
    label: "CHAdeMO",
    help: "A fast-charging plug used by some older electric cars.",
  },
];

export const POWER_PRESETS_KW = [3.3, 7.4, 11, 15, 22, 30, 50];

export const AMENITY_OPTIONS: { value: string; label: string }[] = [
  { value: "CCTV", label: "CCTV" },
  { value: "covered", label: "Covered" },
  { value: "security guard", label: "Security guard" },
  { value: "24/7 access", label: "24/7 access" },
  { value: "washroom nearby", label: "Washroom nearby" },
  { value: "lighting", label: "Good lighting" },
];

export const DAY_LABELS = [
  { value: 0, short: "Sun", long: "Sunday" },
  { value: 1, short: "Mon", long: "Monday" },
  { value: 2, short: "Tue", long: "Tuesday" },
  { value: 3, short: "Wed", long: "Wednesday" },
  { value: 4, short: "Thu", long: "Thursday" },
  { value: 5, short: "Fri", long: "Friday" },
  { value: 6, short: "Sat", long: "Saturday" },
];

export { PLATFORM_FEE_RATE };

export function priceHint(category: "parking" | "charger" | "both"): string {
  if (category === "parking") return "Hosts nearby usually charge ₹20–60/hr for parking.";
  if (category === "charger")
    return "Chargers usually earn ₹60–150/hr, depending on how fast your charger is.";
  return "Parking alone usually earns ₹20–60/hr; add a charger and you can ask for more.";
}

export function earningsAfterFee(pricePerHour: number): number {
  return Math.round(pricePerHour * (1 - PLATFORM_FEE_RATE));
}
