import { z } from "zod";

const MAX_PHOTOS = 8;

const photoSchema = z.object({
  url: z.string().trim().min(1).max(2048).url("That doesn't look like a valid photo URL."),
  path: z.string().trim().min(1).max(512),
});

export const wizardSchema = z
  .object({
    category: z.enum(["parking", "charger", "both"]),

    title: z
      .string()
      .trim()
      .min(5, "Give your spot a short, clear title (at least 5 characters).")
      .max(80, "Keep the title under 80 characters."),
    locality: z.string().trim().min(2, "Enter the area or neighbourhood.").max(80),
    city: z.string().trim().min(2, "Enter the city.").max(80),
    lat: z.number().min(-90).max(90).nullable(),
    lng: z.number().min(-180).max(180).nullable(),

    vehicleTypes: z.array(z.enum(["2W", "4W"])).max(2),
    covered: z.boolean().nullable(),
    slots: z.number().int().min(1).max(50).nullable(),
    sizeNotes: z.string().trim().max(300),

    connectorTypes: z
      .array(z.enum(["CCS2", "Type 2", "Bharat AC-001", "15A socket", "CHAdeMO"]))
      .max(5),
    powerKw: z.number().positive().max(1000).nullable(),

    amenities: z.array(z.string().trim().max(40)).max(10),

    pricePerHour: z.number().positive().max(10000).nullable(),
    rules: z.string().trim().max(500),
    arrivalNotes: z.string().trim().max(500),

    availableHours: z
      .array(z.string().regex(/^[0-6]-\d{1,2}$/, "Invalid time slot."))
      .max(7 * 24),

    photos: z.array(photoSchema).max(MAX_PHOTOS, `Add up to ${MAX_PHOTOS} photos.`),
  })
  .superRefine((data, ctx) => {
    if (data.lat === null || data.lng === null) {
      ctx.addIssue({
        code: "custom",
        path: ["lat"],
        message: "Search for your address or drop the pin on the map.",
      });
    }

    const needsParkingDetails = data.category === "parking" || data.category === "both";
    const needsChargerDetails = data.category === "charger" || data.category === "both";

    if ((needsParkingDetails || needsChargerDetails) && data.vehicleTypes.length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["vehicleTypes"],
        message: "Choose at least one vehicle type.",
      });
    }

    if (needsParkingDetails) {
      if (data.covered === null) {
        ctx.addIssue({
          code: "custom",
          path: ["covered"],
          message: "Let drivers know if it's covered or open.",
        });
      }
      if (!data.slots || data.slots < 1) {
        ctx.addIssue({
          code: "custom",
          path: ["slots"],
          message: "Enter how many vehicles can park here.",
        });
      }
    }

    if (needsChargerDetails) {
      if (data.connectorTypes.length === 0) {
        ctx.addIssue({
          code: "custom",
          path: ["connectorTypes"],
          message: "Choose at least one connector type.",
        });
      }
      if (!data.powerKw || data.powerKw <= 0) {
        ctx.addIssue({
          code: "custom",
          path: ["powerKw"],
          message: "Enter the charger's power in kW.",
        });
      }
    }

    if (!data.pricePerHour || data.pricePerHour <= 0) {
      ctx.addIssue({
        code: "custom",
        path: ["pricePerHour"],
        message: "Enter a price greater than ₹0.",
      });
    }

    if (data.availableHours.length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["availableHours"],
        message: "Paint at least one hour drivers can book.",
      });
    }

    if (data.photos.length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["photos"],
        message: "Add at least one photo before publishing.",
      });
    }
  });

export type WizardSchema = z.infer<typeof wizardSchema>;
