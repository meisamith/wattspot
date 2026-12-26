"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { AsyncButton, type AsyncButtonStatus } from "@/components/shared/async-button";
import { formatRupees } from "@/lib/money";
import { updateMonthlyGoalAction } from "./actions";

export function MonthlyGoal({
  thisMonthEarnings,
  goal,
}: {
  thisMonthEarnings: number;
  goal: number | null;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(String(goal ?? 2000));
  const [status, setStatus] = useState<AsyncButtonStatus>("idle");

  async function handleSave() {
    const value = Number(draft);
    if (!Number.isFinite(value) || value <= 0) {
      toast.error("Enter a goal greater than ₹0");
      return;
    }
    setStatus("loading");
    const result = await updateMonthlyGoalAction(value);
    if (!result.ok) {
      setStatus("idle");
      toast.error("Couldn't save your goal", { description: result.error });
      return;
    }
    setStatus("success");
    setEditing(false);
    router.refresh();
    setTimeout(() => setStatus("idle"), 1000);
  }

  if (editing) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm text-muted-foreground">Goal: ₹</span>
        <Input
          type="number"
          inputMode="numeric"
          min={1}
          className="h-9 w-28"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          aria-label="Monthly earnings goal in rupees"
          autoFocus
        />
        <span className="text-sm text-muted-foreground">/month</span>
        <AsyncButton
          size="sm"
          status={status}
          onErrorSettled={() => setStatus("idle")}
          onClick={handleSave}
          idleLabel="Save"
          loadingLabel="Saving…"
          successLabel="Saved"
        />
        <Button type="button" variant="ghost" size="sm" onClick={() => setEditing(false)}>
          Cancel
        </Button>
      </div>
    );
  }

  if (goal === null) {
    return (
      <button
        type="button"
        onClick={() => {
          setDraft("2000");
          setEditing(true);
        }}
        className="flex items-center gap-1.5 text-sm font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Target className="size-4" aria-hidden="true" />
        Set a goal: ₹2,000/month
      </button>
    );
  }

  const pct = Math.min(100, Math.round((thisMonthEarnings / goal) * 100));

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted-foreground">
          ₹{formatRupees(thisMonthEarnings)} of ₹{formatRupees(goal)} goal
        </span>
        <button
          type="button"
          onClick={() => {
            setDraft(String(goal));
            setEditing(true);
          }}
          className="text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Edit
        </button>
      </div>
      <Progress value={pct} aria-label="Progress toward your monthly earnings goal" />
    </div>
  );
}
