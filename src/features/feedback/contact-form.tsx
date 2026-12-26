"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Check } from "lucide-react";
import { Field, FieldGroup, FieldLabel, FieldError, FieldDescription } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { AsyncButton, type AsyncButtonStatus } from "@/components/shared/async-button";
import { HoneypotField } from "@/components/shared/honeypot-field";
import { createFeedbackAction } from "./actions";

const MESSAGE_MAX = 1000;

// Contact messages are saved through the same feedback table/action as the
// in-app feedback widget — this surface just doesn't ask for a star rating,
// so it supplies a neutral default under the hood.
const CONTACT_DEFAULT_RATING = 5;
const CONTACT_CATEGORY = "other" as const;

export function ContactForm() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState("");
  const [status, setStatus] = useState<AsyncButtonStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function handleSubmit() {
    if (message.trim().length < 5) {
      setError("Tell us a little more.");
      return;
    }
    setError(null);
    setStatus("loading");
    const result = await createFeedbackAction({
      rating: CONTACT_DEFAULT_RATING,
      category: CONTACT_CATEGORY,
      message,
      email,
      page: "/contact",
      website,
    });

    if (!result.ok) {
      setStatus("error");
      setError(result.error);
      return;
    }
    setStatus("success");
    toast.success("Message sent");
    setTimeout(() => setSent(true), 350);
  }

  if (sent) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border border-border bg-muted/40 px-6 py-12 text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Check className="size-5" aria-hidden="true" />
        </span>
        <div className="space-y-1">
          <p className="font-medium text-foreground">Thanks — we&apos;ll get back to you</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            We read every message. If you left an email, we&apos;ll follow up there.
          </p>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={(e) => e.preventDefault()} className="relative">
      <HoneypotField value={website} onChange={setWebsite} />
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="contact-email">Email</FieldLabel>
          <Input
            id="contact-email"
            type="email"
            className="h-11"
            placeholder="you@example.com"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <FieldDescription>So we can reply — optional, but we can&apos;t follow up without it.</FieldDescription>
        </Field>

        <Field>
          <FieldLabel htmlFor="contact-message">Message</FieldLabel>
          <Textarea
            id="contact-message"
            rows={5}
            maxLength={MESSAGE_MAX}
            placeholder="What's on your mind?"
            value={message}
            onChange={(e) => setMessage(e.target.value.slice(0, MESSAGE_MAX))}
            aria-invalid={!!error}
          />
          <p className="text-right text-xs text-muted-foreground">
            {message.length}/{MESSAGE_MAX}
          </p>
          <FieldError errors={error ? [{ message: error }] : []} />
        </Field>

        <AsyncButton
          type="button"
          size="lg"
          className="w-full"
          status={status}
          onErrorSettled={() => setStatus("idle")}
          onClick={handleSubmit}
          idleLabel="Send message"
          loadingLabel="Sending…"
          successLabel="Sent"
        />
      </FieldGroup>
    </form>
  );
}
