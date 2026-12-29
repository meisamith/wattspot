"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { Check, MessageCircleHeart } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { AsyncButton, type AsyncButtonStatus } from "@/components/shared/async-button";
import { createFeedbackAction } from "./actions";
import { FeedbackFormFields } from "./feedback-form-fields";
import type { FeedbackCategory } from "@/types/database";

export function FeedbackButton() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [rating, setRating] = useState(0);
  const [category, setCategory] = useState<FeedbackCategory>("other");
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [status, setStatus] = useState<AsyncButtonStatus>("idle");
  const [error, setError] = useState<string | null>(null);

  function reset() {
    setRating(0);
    setCategory("other");
    setMessage("");
    setEmail("");
    setWebsite("");
    setError(null);
    setStatus("idle");
    setSubmitted(false);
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
    setStatus("loading");
    const result = await createFeedbackAction({
      rating,
      category,
      message,
      email,
      page: pathname,
      website,
    });

    if (!result.ok) {
      setStatus("error");
      setError(result.error);
      return;
    }
    setStatus("success");
    setTimeout(() => setSubmitted(true), 350);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) reset();
      }}
    >
      <DialogTrigger asChild>
        <Button
          className="fixed right-4 bottom-4 z-[5] h-11 gap-1.5 rounded-full shadow-lg sm:right-6 sm:bottom-6"
          aria-label="Give feedback"
        >
          <MessageCircleHeart className="size-4" aria-hidden="true" />
          <span className="hidden sm:inline">Feedback</span>
        </Button>
      </DialogTrigger>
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
              <DialogTitle>Share feedback</DialogTitle>
              <DialogDescription>Tell us what&apos;s working and what&apos;s not. Takes 30 seconds.</DialogDescription>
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

            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)} disabled={status === "loading"}>
                Cancel
              </Button>
              <AsyncButton
                status={status}
                onErrorSettled={() => setStatus("idle")}
                onClick={handleSubmit}
                idleLabel="Send feedback"
                loadingLabel="Sending…"
                successLabel="Sent"
              />
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
