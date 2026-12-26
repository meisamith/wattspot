"use client";

import type { UseFormReturn } from "react-hook-form";
import type { WizardFormValues } from "@/features/host/types";
import { CATEGORY_OPTIONS } from "@/lib/spot-options";
import { cn } from "@/lib/utils";

export function StepCategory({ form }: { form: UseFormReturn<WizardFormValues> }) {
  const category = form.watch("category");

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-foreground">What are you listing?</h2>
        <p className="text-sm text-muted-foreground">
          Pick whichever fits best — you can change this later.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {CATEGORY_OPTIONS.map(({ value, icon: Icon, title, description }) => {
          const selected = category === value;
          return (
            <button
              key={value}
              type="button"
              onClick={() =>
                form.setValue("category", value, { shouldValidate: true, shouldDirty: true })
              }
              aria-pressed={selected}
              className={cn(
                "flex min-h-40 flex-col items-center gap-3 rounded-xl border p-6 text-center shadow-sm transition-all hover:shadow-md",
                selected
                  ? "border-primary bg-primary/5 ring-2 ring-primary"
                  : "border-border bg-card hover:border-primary/40",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
              )}
            >
              <span
                className={cn(
                  "flex size-12 items-center justify-center rounded-full",
                  selected ? "bg-primary text-primary-foreground" : "bg-primary/10 text-primary",
                )}
              >
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <span className="font-semibold text-foreground">{title}</span>
              <span className="text-sm text-muted-foreground">{description}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
