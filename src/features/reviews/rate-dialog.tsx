"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { StarRatingInput } from "@/components/shared/star-rating-input";
import { AsyncButton, type AsyncButtonStatus } from "@/components/shared/async-button";
import { createReviewAction } from "./actions";

const COMMENT_MAX = 500;

export function RateExperienceDialog({
  bookingId,
  spotTitle,
  trigger,
}: {
  bookingId: string;
  spotTitle: string;
  trigger: React.ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [status, setStatus] = useState<AsyncButtonStatus>("idle");
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit() {
    if (rating === 0) {
      setError("Pick a star rating.");
      return;
    }
    setError(null);
    setStatus("loading");
    const result = await createReviewAction({ bookingId, rating, comment: comment.trim() || undefined });

    if (!result.ok) {
      setStatus("error");
      setError(result.error);
      return;
    }

    setStatus("success");
    toast.success("Thanks for the review!");
    setTimeout(() => {
      setOpen(false);
      router.refresh();
    }, 350);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          setRating(0);
          setComment("");
          setError(null);
          setStatus("idle");
        }
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Rate your experience</DialogTitle>
          <DialogDescription>How was your visit to &quot;{spotTitle}&quot;?</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <StarRatingInput value={rating} onChange={setRating} />

          <div className="space-y-1.5">
            <Textarea
              value={comment}
              onChange={(e) => setComment(e.target.value.slice(0, COMMENT_MAX))}
              placeholder="Anything else drivers should know? (optional)"
              rows={4}
              maxLength={COMMENT_MAX}
              aria-label="Comment"
            />
            <p className="text-right text-xs text-muted-foreground">
              {comment.length}/{COMMENT_MAX}
            </p>
          </div>

          {error ? <p className="text-sm text-destructive">{error}</p> : null}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={status === "loading"}>
            Cancel
          </Button>
          <AsyncButton
            status={status}
            onErrorSettled={() => setStatus("idle")}
            onClick={handleSubmit}
            idleLabel="Submit review"
            loadingLabel="Submitting…"
            successLabel="Submitted"
          />
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
