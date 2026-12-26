import { z } from "zod";

export const createReviewSchema = z.object({
  bookingId: z.string().uuid(),
  rating: z.number().int().min(1, "Pick a star rating.").max(5),
  comment: z.string().trim().max(500, "Keep it under 500 characters.").optional(),
});
export type CreateReviewInput = z.infer<typeof createReviewSchema>;
