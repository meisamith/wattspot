"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { createFeedbackAction, dismissPostBookingFeedbackPromptAction } from "./actions";
import { FeedbackFormFields } from "./feedback-form-fields";
import type { FeedbackCategory } from "@/types/database";

export function PostBookingFeedbackPrompt({ show }: { show: boolean }) {
  const [open, setOpen] = useState(show);
  const [submitted, setSubmitted] = useState(false);
  const [rating, setRating] = useState(0);
  const [category, setCategory] = useState<FeedbackCategory>("other");
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!show) return null;

  async function handleDismiss() {
    setOpen(false);
    await dismissPostBookingFeedbackPromptAction();
  }

  async function handleSubmit() {
    if (rating === 0) {
      setError("Pick a star rating.");
      return;
    }
    if (message.trim().length < 5) {
      setError("Tell us a little more.");
      return;
    }
    setError(null);
    setSubmitting(true);
    const result = await createFeedbackAction({
      rating,
      category,
      message,
      email,
      page: "post-booking-prompt",
      website,
    });
    setSubmitting(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }
    await dismissPostBookingFeedbackPromptAction();
    setSubmitted(true);
  }

  return (
    <Dialog open={open} onOpenChange={(next) => (!next ? handleDismiss() : setOpen(next))}>
      <DialogContent>
        {submitted ? (
          <div className="space-y-3 py-4 text-center">
            <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Check className="size-6" aria-hidden="true" />
            </div>
            <DialogTitle>Thanks for the feedback!</DialogTitle>
            <DialogDescription>We read every message — this really helps.</DialogDescription>
            <Button className="w-full" onClick={() => setOpen(false)}>
              Done
            </Button>
          </div>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>How was WattSpot?</DialogTitle>
              <DialogDescription>
                You just completed a booking — we&apos;d love to hear how it went.
              </DialogDescription>
            </DialogHeader>

            <FeedbackFormFields
              rating={rating}
              onRatingChange={setRating}
              category={category}
              onCategoryChange={setCategory}
              message={message}
              onMessageChange={setMessage}
              email={email}
              onEmailChange={setEmail}
              website={website}
              onWebsiteChange={setWebsite}
            />

            {error ? <p className="text-sm text-destructive">{error}</p> : null}

            <DialogFooter className="flex-col gap-2 sm:flex-row">
              <Button variant="ghost" onClick={handleDismiss} disabled={submitting}>
                Don&apos;t ask again
              </Button>
              <Button onClick={handleSubmit} disabled={submitting}>
                {submitting ? "Sending…" : "Send feedback"}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
