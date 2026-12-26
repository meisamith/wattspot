import { Check } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { WIZARD_STEPS } from "@/features/host/types";
import { cn } from "@/lib/utils";

export function WizardProgress({ stepIndex }: { stepIndex: number }) {
  const total = WIZARD_STEPS.length;
  const percent = Math.round(((stepIndex + 1) / total) * 100);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-sm">
        <p className="font-medium text-foreground">
          Step {stepIndex + 1} of {total} · {WIZARD_STEPS[stepIndex].label}
        </p>
        <p className="text-muted-foreground">{percent}%</p>
      </div>
      <Progress value={percent} aria-label={`Step ${stepIndex + 1} of ${total}`} />

      <ol className="hidden items-center gap-1 sm:flex">
        {WIZARD_STEPS.map((step, i) => {
          const isDone = i < stepIndex;
          const isCurrent = i === stepIndex;
          return (
            <li key={step.id} className="flex flex-1 items-center gap-1 last:flex-none">
              <div className="flex flex-col items-center gap-1">
                <span
                  className={cn(
                    "flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-medium transition-colors",
                    isDone && "bg-primary text-primary-foreground",
                    isCurrent && "bg-primary/15 text-primary ring-2 ring-primary",
                    !isDone && !isCurrent && "bg-muted text-muted-foreground",
                  )}
                  aria-current={isCurrent ? "step" : undefined}
                >
                  {isDone ? <Check className="size-3.5" aria-hidden="true" /> : i + 1}
                </span>
                <span
                  className={cn(
                    "text-[11px]",
                    isCurrent ? "font-medium text-foreground" : "text-muted-foreground",
                  )}
                >
                  {step.label}
                </span>
              </div>
              {i < total - 1 ? (
                <div
                  className={cn("mx-1 h-px flex-1", isDone ? "bg-primary" : "bg-border")}
                  aria-hidden="true"
                />
              ) : null}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
