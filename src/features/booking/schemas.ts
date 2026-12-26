import { z } from "zod";

export const createBookingSchema = z.object({
  spotId: z.string().uuid(),
  dateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date."),
  startTime: z.string().regex(/^\d{2}:\d{2}$/, "Pick a start time."),
  endTime: z.string().regex(/^\d{2}:\d{2}$/, "Pick an end time."),
  vehicleType: z.enum(["2W", "4W"]),
  connectorType: z
    .enum(["CCS2", "Type 2", "Bharat AC-001", "15A socket", "CHAdeMO"])
    .nullable(),
});
export type CreateBookingInput = z.infer<typeof createBookingSchema>;
