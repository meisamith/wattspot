"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { PartyPopper } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { SuccessBadge } from "@/components/shared/success-badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import type { AsyncButtonStatus } from "@/components/shared/async-button";
import { wizardSchema } from "@/features/host/schemas";
import {
  STEP_FIELDS,
  WIZARD_STEPS,
  type WizardFormValues,
  type WizardStepId,
} from "@/features/host/types";
import { readDraft, writeDraft, clearDraft } from "@/features/host/use-draft";
import { createSpotAction, updateSpotAction } from "@/features/host/actions";
import { WizardProgress } from "@/features/host/wizard-progress";
import { StepCategory } from "@/features/host/steps/step-category";
import { StepLocation } from "@/features/host/steps/step-location";
import { StepDetails } from "@/features/host/steps/step-details";
import { StepPrice } from "@/features/host/steps/step-price";
import { StepAvailability } from "@/features/host/steps/step-availability";
import { StepPhotos } from "@/features/host/steps/step-photos";
import { StepReview } from "@/features/host/steps/step-review";

const DRAFT_KEY = "wattspot:host-wizard-draft";

function emptyValues(): WizardFormValues {
  return {
    // Left unset on purpose so no card looks pre-selected on step one.
    category: undefined as unknown as WizardFormValues["category"],
    title: "",
    locality: "",
    city: "",
    lat: null,
    lng: null,
    vehicleTypes: [],
    covered: null,
    slots: null,
    sizeNotes: "",
    connectorTypes: [],
    powerKw: null,
    amenities: [],
    pricePerHour: null,
    rules: "",
    arrivalNotes: "",
    availableHours: [],
    photos: [],
  };
}

export function HostWizard({
  mode,
  spotId,
  initialValues,
}: {
  mode: "create" | "edit";
  spotId?: string;
  initialValues?: WizardFormValues;
}) {
  const router = useRouter();
  const [stepIndex, setStepIndex] = useState(0);
  const [publishStatus, setPublishStatus] = useState<AsyncButtonStatus>("idle");
  const [published, setPublished] = useState<{ id: string } | null>(null);
  const [draftPrompt, setDraftPrompt] = useState(false);
  const draftChecked = useRef(false);

  const form = useForm<WizardFormValues>({
    resolver: zodResolver(wizardSchema),
    mode: "onTouched",
    defaultValues: initialValues ?? emptyValues(),
  });

  useEffect(() => {
    if (mode !== "create" || draftChecked.current) return;
    draftChecked.current = true;
    const draft = readDraft(DRAFT_KEY);
    if (draft) setDraftPrompt(true);
  }, [mode]);

  const watchedValues = useWatch({ control: form.control });

  // Autosave the draft (create mode only — an edit already has a saved spot).
  useEffect(() => {
    if (mode !== "create" || draftPrompt) return;
    const timer = setTimeout(() => {
      writeDraft(DRAFT_KEY, stepIndex, form.getValues());
    }, 600);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [watchedValues, stepIndex, mode, draftPrompt]);

  const currentStepId = WIZARD_STEPS[stepIndex].id;

  const stepIsValid = useMemo(() => {
    const fields = STEP_FIELDS[currentStepId];
    if (fields.length === 0) return true;
    const result = wizardSchema.safeParse(watchedValues);
    if (result.success) return true;
    const relevant = new Set<string>(fields);
    return !result.error.issues.some((issue) => relevant.has(String(issue.path[0])));
  }, [watchedValues, currentStepId]);

  function resumeDraft() {
    const draft = readDraft(DRAFT_KEY);
    if (draft) {
      form.reset(draft.values);
      setStepIndex(Math.min(draft.step, WIZARD_STEPS.length - 1));
    }
    setDraftPrompt(false);
  }

  function discardDraft() {
    clearDraft(DRAFT_KEY);
    setDraftPrompt(false);
  }

  async function handleNext() {
    const fields = STEP_FIELDS[currentStepId];
    const valid = fields.length === 0 ? true : await form.trigger(fields);
    if (!valid) return;
    setStepIndex((i) => Math.min(i + 1, WIZARD_STEPS.length - 1));
  }

  function handleBack() {
    setStepIndex((i) => Math.max(i - 1, 0));
  }

  function jumpToStep(step: WizardStepId) {
    const index = WIZARD_STEPS.findIndex((s) => s.id === step);
    if (index >= 0) setStepIndex(index);
  }

  async function handlePublish() {
    const valid = await form.trigger();
    if (!valid) {
      const errorFields = Object.keys(form.formState.errors);
      const firstBadStep = WIZARD_STEPS.findIndex((step) =>
        STEP_FIELDS[step.id].some((f) => errorFields.includes(f)),
      );
      if (firstBadStep >= 0) setStepIndex(firstBadStep);
      toast.error("A few things need fixing", {
        description: "We've jumped you to the step that needs attention.",
      });
      return;
    }

    setPublishStatus("loading");
    const values = form.getValues();
    const result =
      mode === "create"
        ? await createSpotAction(values)
        : await updateSpotAction(spotId as string, values);

    if (!result.ok) {
      setPublishStatus("error");
      toast.error(mode === "create" ? "Couldn't publish your spot" : "Couldn't save changes", {
        description: result.error,
      });
      return;
    }

    setPublishStatus("success");
    if (mode === "create") {
      clearDraft(DRAFT_KEY);
      setTimeout(() => setPublished({ id: result.data.id }), 350);
    } else {
      toast.success("Changes saved");
      setTimeout(() => {
        router.push("/host/spots");
        router.refresh();
      }, 350);
    }
  }

  if (published) {
    return (
      <Card className="mx-auto max-w-lg text-center ring-1 ring-foreground/10">
        <CardContent className="flex flex-col items-center gap-4 py-10">
          <SuccessBadge icon={PartyPopper} className="size-16" />
          <div>
            <h2 className="text-xl font-semibold text-foreground">You&apos;re live!</h2>
            <p className="mt-1 text-muted-foreground">
              Your spot is published and drivers can now find it.
            </p>
          </div>
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            <Button asChild size="lg" className="w-full sm:w-auto">
              <Link href={`/host/spots/${published.id}/edit`}>View your listing</Link>
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="w-full sm:w-auto"
              onClick={() => {
                form.reset(emptyValues());
                setPublished(null);
                setStepIndex(0);
              }}
            >
              List another spot
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <AlertDialog open={draftPrompt} onOpenChange={setDraftPrompt}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Continue your draft?</AlertDialogTitle>
            <AlertDialogDescription>
              You have an unfinished listing saved on this device. Pick up where you left off, or
              start fresh.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={discardDraft}>Start over</AlertDialogCancel>
            <AlertDialogAction onClick={resumeDraft}>Continue draft</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <WizardProgress stepIndex={stepIndex} />

      <form onSubmit={(e) => e.preventDefault()}>
        {currentStepId === "category" ? <StepCategory form={form} /> : null}
        {currentStepId === "location" ? <StepLocation form={form} /> : null}
        {currentStepId === "details" ? <StepDetails form={form} /> : null}
        {currentStepId === "price" ? <StepPrice form={form} /> : null}
        {currentStepId === "availability" ? <StepAvailability form={form} /> : null}
        {currentStepId === "photos" ? <StepPhotos form={form} /> : null}
        {currentStepId === "review" ? (
          <StepReview
            form={form}
            onEditStep={jumpToStep}
            onPublish={handlePublish}
            publishStatus={publishStatus}
            onPublishErrorSettled={() => setPublishStatus("idle")}
            publishLabel={mode === "create" ? "Publish listing" : "Save changes"}
          />
        ) : null}
      </form>

      {currentStepId !== "review" ? (
        <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
          <Button type="button" variant="outline" onClick={handleBack} disabled={stepIndex === 0}>
            Back
          </Button>
          <Button type="button" onClick={handleNext} disabled={!stepIsValid}>
            Next
          </Button>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
          <Button type="button" variant="outline" onClick={handleBack}>
            Back
          </Button>
        </div>
      )}
    </div>
  );
}
