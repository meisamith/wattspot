"use client";

import { useEffect, useState } from "react";
import type { UseFormReturn } from "react-hook-form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field, FieldGroup, FieldLabel, FieldError, FieldDescription } from "@/components/ui/field";
import { priceHint, earningsAfterFee, PLATFORM_FEE_RATE } from "@/lib/spot-options";
import { fetchNearbyPriceRange } from "@/features/host/price-hint";
import type { WizardFormValues } from "@/features/host/types";

export function StepPrice({ form }: { form: UseFormReturn<WizardFormValues> }) {
  const {
    register,
    setValue,
    watch,
    formState: { errors },
  } = form;

  const category = watch("category");
  const pricePerHour = watch("pricePerHour");
  const city = watch("city");
  const [nearbyRange, setNearbyRange] = useState<{ min: number; max: number } | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchNearbyPriceRange(city).then((range) => {
      if (!cancelled) setNearbyRange(range);
    });
    return () => {
      cancelled = true;
    };
  }, [city]);

  const priceHintText = nearbyRange
    ? `Spots near you go for ₹${nearbyRange.min}–${nearbyRange.max}/hr.`
    : priceHint(category);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-foreground">Set your price</h2>
        <p className="text-sm text-muted-foreground">
          You can change this anytime from your listing.
        </p>
      </div>

      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="pricePerHour">Price per hour</FieldLabel>
          <div className="relative">
            <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground">
              ₹
            </span>
            <Input
              id="pricePerHour"
              type="number"
              inputMode="decimal"
              min={1}
              className="h-11 pl-7"
              placeholder="e.g. 40"
              value={pricePerHour ?? ""}
              onChange={(e) =>
                setValue(
                  "pricePerHour",
                  e.target.value === "" ? null : Number(e.target.value),
                  { shouldValidate: true, shouldDirty: true },
                )
              }
              aria-invalid={!!errors.pricePerHour}
            />
          </div>
          <FieldDescription>{priceHintText}</FieldDescription>
          <FieldError errors={[errors.pricePerHour]} />
        </Field>

        {pricePerHour ? (
          <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
            <p className="text-sm text-muted-foreground">
              After WattSpot&apos;s {Math.round(PLATFORM_FEE_RATE * 100)}% fee, you&apos;ll earn
            </p>
            <p className="text-2xl font-semibold text-primary">
              ₹{earningsAfterFee(pricePerHour)}{" "}
              <span className="text-base font-normal text-muted-foreground">per hour</span>
            </p>
          </div>
        ) : null}

        <Field>
          <FieldLabel htmlFor="rules">House rules (optional)</FieldLabel>
          <Textarea
            id="rules"
            placeholder="e.g. Please call on arrival. No overnight parking."
            {...register("rules")}
          />
        </Field>
      </FieldGroup>
    </div>
  );
}
