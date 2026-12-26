"use client";

import type { UseFormReturn } from "react-hook-form";
import { MapPin, Pencil, Zap } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { AsyncButton, type AsyncButtonStatus } from "@/components/shared/async-button";
import {
  CATEGORY_OPTIONS,
  earningsAfterFee,
  DAY_LABELS,
} from "@/lib/spot-options";
import { hoursToWindows } from "@/features/host/availability-grid";
import { formatTime12h } from "@/lib/time-format";
import { SpotImage } from "@/components/shared/spot-image";
import type { WizardFormValues, WizardStepId } from "@/features/host/types";

const CATEGORY_LABEL: Record<string, string> = {
  parking: "Parking",
  charger: "EV charger",
  both: "Parking + charger",
};

export function StepReview({
  form,
  onEditStep,
  onPublish,
  publishStatus,
  onPublishErrorSettled,
  publishLabel,
}: {
  form: UseFormReturn<WizardFormValues>;
  onEditStep: (step: WizardStepId) => void;
  onPublish: () => void;
  publishStatus: AsyncButtonStatus;
  onPublishErrorSettled: () => void;
  publishLabel: string;
}) {
  const values = form.watch();
  const cover = values.photos[0]?.url;
  const categoryMeta = CATEGORY_OPTIONS.find((c) => c.value === values.category);
  const windows = hoursToWindows(values.availableHours).sort((a, b) =>
    a.day_of_week === b.day_of_week ? a.start_time.localeCompare(b.start_time) : a.day_of_week - b.day_of_week,
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-foreground">Review &amp; publish</h2>
        <p className="text-sm text-muted-foreground">
          This is how your listing will look to drivers. You can edit anything below.
        </p>
      </div>

      <Card className="overflow-hidden ring-1 ring-foreground/10">
        <div className="relative aspect-video w-full bg-muted">
          <SpotImage src={cover} alt="" category={values.category} sizes="(min-width: 640px) 512px, 100vw" />
          <Badge className="absolute top-3 left-3 bg-background text-foreground">
            {CATEGORY_LABEL[values.category] ?? categoryMeta?.title}
          </Badge>
        </div>
        <CardContent className="space-y-3 pt-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-semibold text-foreground">{values.title || "Untitled spot"}</h3>
              <p className="flex items-center gap-1 text-sm text-muted-foreground">
                <MapPin className="size-3.5" />
                {[values.locality, values.city].filter(Boolean).join(", ") || "No address yet"}
              </p>
            </div>
            <div className="shrink-0 text-right">
              <p className="font-semibold text-foreground">₹{values.pricePerHour ?? "—"}/hr</p>
              {values.pricePerHour ? (
                <p className="text-xs text-muted-foreground">
                  you earn ₹{earningsAfterFee(values.pricePerHour)}
                </p>
              ) : null}
            </div>
          </div>

          {values.connectorTypes.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
              <Zap className="size-3.5" />
              {values.connectorTypes.join(", ")}
              {values.powerKw ? ` · ${values.powerKw} kW` : ""}
            </div>
          ) : null}

          {values.amenities.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {values.amenities.map((a) => (
                <Badge key={a} variant="secondary">
                  {a}
                </Badge>
              ))}
            </div>
          ) : null}

          <div className="rounded-lg bg-muted/50 p-3 text-sm text-muted-foreground">
            <p className="font-medium text-foreground">Available</p>
            {windows.length === 0 ? (
              <p>No hours painted yet</p>
            ) : (
              <ul className="mt-1 space-y-0.5">
                {windows.map((w, i) => (
                  <li key={`${w.day_of_week}-${w.start_time}-${i}`}>
                    {DAY_LABELS[w.day_of_week].long}: {formatTime12h(w.start_time)} – {formatTime12h(w.end_time)}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="space-y-2">
        {(
          [
            ["category", "What you're listing"],
            ["location", "Location"],
            ["details", "Details"],
            ["price", "Price & rules"],
            ["availability", "Availability"],
            ["photos", "Photos"],
          ] as [WizardStepId, string][]
        ).map(([step, label]) => (
          <button
            key={step}
            type="button"
            onClick={() => onEditStep(step)}
            className="flex w-full items-center justify-between rounded-lg border border-border px-4 py-2.5 text-sm hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="text-foreground">{label}</span>
            <span className="flex items-center gap-1 text-primary">
              <Pencil className="size-3.5" /> Edit
            </span>
          </button>
        ))}
      </div>

      <AsyncButton
        type="button"
        size="lg"
        className="w-full"
        status={publishStatus}
        onErrorSettled={onPublishErrorSettled}
        onClick={onPublish}
        idleLabel={publishLabel}
        loadingLabel={publishLabel.startsWith("Publish") ? "Publishing…" : "Saving…"}
        successLabel={publishLabel.startsWith("Publish") ? "Published" : "Saved"}
      />
    </div>
  );
}
