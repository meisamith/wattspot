import { z } from "zod";

export const FEEDBACK_CATEGORIES = [
  { value: "bug", label: "Bug" },
  { value: "idea", label: "Idea" },
  { value: "love_it", label: "Love it" },
  { value: "other", label: "Other" },
] as const;

export const feedbackSchema = z.object({
  rating: z.number().int().min(1, "Pick a star rating.").max(5),
  category: z.enum(["bug", "idea", "love_it", "other"]),
  message: z
    .string()
    .trim()
    .min(5, "Tell us a little more.")
    .max(1000, "Keep it under 1000 characters."),
  email: z
    .union([z.string().trim().max(254).email("Enter a valid email address."), z.literal("")])
    .optional(),
  page: z.string().max(200).optional(),
  // Honeypot — a real user never fills this (it's visually hidden); a bot
  // that blindly fills every field will, so any non-empty value here means
  // "silently pretend this succeeded" rather than actually writing a row.
  website: z.string().max(200).optional(),
});
export type FeedbackInput = z.infer<typeof feedbackSchema>;
