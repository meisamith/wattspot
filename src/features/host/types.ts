import type { WizardSchema } from "@/features/host/schemas";

export type WizardCategory = "parking" | "charger" | "both";

export type PhotoValue = {
  url: string;
  path: string;
};

export type WizardFormValues = WizardSchema;

export type WizardStepId =
  | "category"
  | "location"
  | "details"
  | "price"
  | "availability"
  | "photos"
  | "review";

export const WIZARD_STEPS: { id: WizardStepId; label: string }[] = [
  { id: "category", label: "What" },
  { id: "location", label: "Where" },
  { id: "details", label: "Details" },
  { id: "price", label: "Price" },
  { id: "availability", label: "Hours" },
  { id: "photos", label: "Photos" },
  { id: "review", label: "Review" },
];

export const STEP_FIELDS: Record<WizardStepId, (keyof WizardFormValues)[]> = {
  category: ["category"],
  location: ["title", "locality", "city", "lat", "lng"],
  details: [
    "vehicleTypes",
    "covered",
    "slots",
    "sizeNotes",
    "connectorTypes",
    "powerKw",
    "amenities",
    "arrivalNotes",
  ],
  price: ["pricePerHour", "rules"],
  availability: ["availableHours"],
  photos: ["photos"],
  review: [],
};
