"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Layers, MapPin, BatteryCharging, Wallet, CalendarClock, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { VehiclePickerList } from "@/components/shared/vehicle-picker";
import { findVehicle } from "@/lib/vehicles";
import { completeOnboardingAction } from "@/features/auth/actions";
import type { OnboardingInput } from "@/features/auth/schemas";

type Role = OnboardingInput["role"];

const ROLE_OPTIONS: { role: Role; icon: typeof MapPin; title: string; description: string }[] = [
  {
    role: "driver",
    icon: MapPin,
    title: "Find charging or parking",
    description: "Book a spot near you, by the hour.",
  },
  {
    role: "host",
    icon: BatteryCharging,
    title: "Earn from my spot",
    description: "Share your idle parking or charger.",
  },
  {
    role: "both",
    icon: Layers,
    title: "Both",
    description: "Find spots when you're out, earn from your own.",
  },
];

function stepsForRole(role: Role | null): Array<"role" | "vehicle" | "host"> {
  if (role === "driver") return ["role", "vehicle"];
  if (role === "host") return ["role", "host"];
  if (role === "both") return ["role", "vehicle", "host"];
  return ["role"];
}

export function OnboardingForm({ firstName, next }: { firstName?: string; next?: string }) {
  const router = useRouter();
  const [role, setRole] = useState<Role | null>(null);
  const [vehicleModel, setVehicleModel] = useState<string | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const steps = useMemo(() => stepsForRole(role), [role]);
  const currentStep = steps[stepIndex] ?? "role";

  async function finish(finalRole: Role, options: { forceExplore?: boolean } = {}) {
    setSubmitting(true);
    const result = await completeOnboardingAction({
      role: finalRole,
      vehicleModel: vehicleModel ?? undefined,
    });
    setSubmitting(false);

    if (!result.ok) {
      toast.error("Couldn't save your choice", { description: result.error });
      return;
    }

    router.push(next ?? (options.forceExplore ? "/explore" : result.data.redirectTo));
    router.refresh();
  }

  function handleSelectRole(selected: Role) {
    setRole(selected);
    setStepIndex(0);
    // Advance past "role" immediately so the card tap itself feels like progress.
    const nextSteps = stepsForRole(selected);
    if (nextSteps.length > 1) {
      setStepIndex(1);
    } else {
      finish(selected);
    }
  }

  function handleBack() {
    setStepIndex((i) => Math.max(0, i - 1));
  }

  function handleSkip() {
    finish(role ?? "driver", { forceExplore: true });
  }

  function handleContinueFromVehicle() {
    const isLast = stepIndex === steps.length - 1;
    if (isLast) {
      finish(role ?? "driver");
    } else {
      setStepIndex((i) => i + 1);
    }
  }

  return (
    <div className="w-full max-w-xl">
      {steps.length > 1 ? (
        <div className="mb-6 flex items-center justify-center gap-1.5" aria-hidden="true">
          {steps.map((s, i) => (
            <span
              key={s}
              className={cn(
                "h-1.5 rounded-full transition-all",
                i === stepIndex ? "w-6 bg-accent" : "w-1.5 bg-border",
              )}
            />
          ))}
        </div>
      ) : null}

      {currentStep === "role" ? (
        <div className="text-center">
          <h1 className="text-h1 font-semibold tracking-tight text-foreground">
            {firstName ? `Welcome, ${firstName}! ` : "Welcome! "}
            What brings you here?
          </h1>
          <p className="mt-2 text-muted-foreground">You can always change this later from your profile.</p>

          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {ROLE_OPTIONS.map(({ role: r, icon: Icon, title, description }) => (
              <button
                key={r}
                type="button"
                onClick={() => handleSelectRole(r)}
                disabled={submitting}
                className={cn(
                  "group flex min-h-44 flex-col items-center gap-3 rounded-xl border border-border bg-card p-6 text-center shadow-sm transition-all hover:border-primary/40 hover:shadow-md",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                  "disabled:pointer-events-none disabled:opacity-50",
                )}
              >
                <span className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <span className="font-semibold text-foreground">{title}</span>
                <span className="text-sm text-muted-foreground">{description}</span>
              </button>
            ))}
          </div>

          <div className="mt-6">
            <Button variant="ghost" onClick={handleSkip} disabled={submitting} className="text-muted-foreground">
              Skip for now
            </Button>
          </div>
        </div>
      ) : null}

      {currentStep === "vehicle" ? (
        <div>
          <h1 className="text-center text-h2 font-semibold tracking-tight text-foreground">
            What do you drive?
          </h1>
          <p className="mt-2 text-center text-muted-foreground">
            We&apos;ll use this to show you spots that fit — no more picking connectors.
          </p>

          <div className="mt-8">
            <VehiclePickerList value={vehicleModel} onChange={setVehicleModel} autoFocus />
            {vehicleModel ? (
              <p className="mt-2 text-xs text-muted-foreground">
                Picked {findVehicle(vehicleModel)?.label}. Not sure, or don&apos;t have one yet? Skip for now
                — you can set it later from your profile.
              </p>
            ) : null}
          </div>

          <div className="mt-8 flex items-center justify-between gap-3">
            <Button variant="ghost" onClick={handleSkip} disabled={submitting} className="text-muted-foreground">
              Skip for now
            </Button>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="icon" onClick={handleBack} disabled={submitting} aria-label="Back">
                <ArrowLeft className="size-4" />
              </Button>
              <Button onClick={handleContinueFromVehicle} disabled={!vehicleModel || submitting}>
                {submitting ? "Saving…" : "Continue"}
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {currentStep === "host" ? (
        <div>
          <h1 className="text-center text-h2 font-semibold tracking-tight text-foreground">
            Here&apos;s how hosting works
          </h1>
          <p className="mt-2 text-center text-muted-foreground">
            Three things worth knowing before you list your first spot.
          </p>

          <div className="mt-8 space-y-4">
            {[
              {
                icon: Wallet,
                title: "You set the price, we handle payment",
                description: "Drivers pay online. WattSpot keeps 15% and you get paid after each booking.",
              },
              {
                icon: CalendarClock,
                title: "You control availability",
                description: "List the hours that work for you — change them anytime from My spots.",
              },
              {
                icon: ShieldCheck,
                title: "Pay-after-booking, not before",
                description: "Nothing is charged to a driver until their slot is confirmed and secured.",
              },
            ].map(({ icon: Icon, title, description }) => (
              <div key={title} className="flex gap-3 rounded-xl border border-border bg-card p-4">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-medium text-foreground">{title}</p>
                  <p className="text-sm text-muted-foreground">{description}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-8 flex items-center justify-between gap-3">
            <Button variant="ghost" onClick={handleSkip} disabled={submitting} className="text-muted-foreground">
              Skip for now
            </Button>
            <div className="flex items-center gap-2">
              {steps.length > 1 ? (
                <Button variant="outline" size="icon" onClick={handleBack} disabled={submitting} aria-label="Back">
                  <ArrowLeft className="size-4" />
                </Button>
              ) : null}
              <Button onClick={() => finish(role ?? "host")} disabled={submitting}>
                {submitting ? "Saving…" : "List your first spot"}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
