import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ChipToggle } from "@/components/shared/chip-toggle";
import { StarRatingInput } from "@/components/shared/star-rating-input";
import { HoneypotField } from "@/components/shared/honeypot-field";
import { FEEDBACK_CATEGORIES } from "./schemas";
import type { FeedbackCategory } from "@/types/database";

const MESSAGE_MAX = 1000;

export function FeedbackFormFields({
  rating,
  onRatingChange,
  category,
  onCategoryChange,
  message,
  onMessageChange,
  email,
  onEmailChange,
  website,
  onWebsiteChange,
}: {
  rating: number;
  onRatingChange: (next: number) => void;
  category: FeedbackCategory;
  onCategoryChange: (next: FeedbackCategory) => void;
  message: string;
  onMessageChange: (next: string) => void;
  email: string;
  onEmailChange: (next: string) => void;
  website: string;
  onWebsiteChange: (next: string) => void;
}) {
  return (
    <div className="relative space-y-4">
      <HoneypotField value={website} onChange={onWebsiteChange} />

      <div className="space-y-1.5">
        <p className="text-sm font-medium text-foreground">How would you rate it?</p>
        <StarRatingInput value={rating} onChange={onRatingChange} />
      </div>

      <div className="space-y-1.5">
        <p className="text-sm font-medium text-foreground">Category</p>
        <div className="flex flex-wrap gap-2">
          {FEEDBACK_CATEGORIES.map((c) => (
            <ChipToggle
              key={c.value}
              selected={category === c.value}
              onClick={() => onCategoryChange(c.value)}
            >
              {c.label}
            </ChipToggle>
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="feedback-message">What&apos;s on your mind?</Label>
        <Textarea
          id="feedback-message"
          value={message}
          onChange={(e) => onMessageChange(e.target.value.slice(0, MESSAGE_MAX))}
          rows={4}
          maxLength={MESSAGE_MAX}
          placeholder="Tell us what's working, what's not, or what you'd love to see."
        />
        <p className="text-right text-xs text-muted-foreground">
          {message.length}/{MESSAGE_MAX}
        </p>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="feedback-email">Email (optional)</Label>
        <Input
          id="feedback-email"
          type="email"
          value={email}
          onChange={(e) => onEmailChange(e.target.value)}
          placeholder="you@example.com"
        />
        <p className="text-xs text-muted-foreground">So we can follow up if needed.</p>
      </div>
    </div>
  );
}
