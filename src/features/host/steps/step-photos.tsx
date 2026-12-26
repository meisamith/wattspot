"use client";

import { useRef, useState } from "react";
import type { UseFormReturn } from "react-hook-form";
import { toast } from "sonner";
import { Reorder, useReducedMotion } from "motion/react";
import { ImagePlus, Loader2, Star, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { CoachPill } from "@/components/shared/coach-pill";
import { createClient } from "@/lib/supabase/client";
import { compressImage } from "@/features/host/image-compress";
import { uploadImage } from "@/lib/upload-client";
import { cn } from "@/lib/utils";
import type { WizardFormValues } from "@/features/host/types";

const MAX_PHOTOS = 8;

type PendingUpload = { id: string; previewUrl: string };

export function StepPhotos({ form }: { form: UseFormReturn<WizardFormValues> }) {
  const {
    setValue,
    getValues,
    watch,
    formState: { errors },
  } = form;
  const photos = watch("photos");
  const [pending, setPending] = useState<PendingUpload[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const reduced = useReducedMotion();

  function handleReorder(next: WizardFormValues["photos"]) {
    setValue("photos", next, { shouldValidate: true, shouldDirty: true });
  }

  const slotsLeft = MAX_PHOTOS - photos.length - pending.length;

  async function handleFiles(fileList: FileList | File[]) {
    const files = Array.from(fileList).filter((f) => f.type.startsWith("image/"));
    if (files.length === 0) return;

    if (slotsLeft <= 0) {
      toast.info("You can add up to 6 photos.");
      return;
    }

    const toUpload = files.slice(0, slotsLeft);
    if (files.length > toUpload.length) {
      toast.info(`Only added what fits — you can have up to ${MAX_PHOTOS} photos in total.`);
    }

    for (const file of toUpload) {
      const id = crypto.randomUUID();
      const previewUrl = URL.createObjectURL(file);
      setPending((p) => [...p, { id, previewUrl }]);

      try {
        const compressed = await compressImage(file);
        const { url, path } = await uploadImage(compressed, "spot-photo");
        setValue("photos", [...getValues("photos"), { url, path }], {
          shouldValidate: true,
          shouldDirty: true,
        });
      } catch (err) {
        toast.error("Couldn't upload that photo", {
          description: err instanceof Error ? err.message : "Please try again.",
        });
      } finally {
        setPending((p) => p.filter((item) => item.id !== id));
        URL.revokeObjectURL(previewUrl);
      }
    }
  }

  async function removePhoto(path: string) {
    setValue(
      "photos",
      getValues("photos").filter((p) => p.path !== path),
      { shouldValidate: true, shouldDirty: true },
    );
    const supabase = createClient();
    await supabase.storage.from("spot-photos").remove([path]).catch(() => undefined);
  }

  function setCover(path: string) {
    const current = getValues("photos");
    const target = current.find((p) => p.path === path);
    if (!target) return;
    setValue(
      "photos",
      [target, ...current.filter((p) => p.path !== path)],
      { shouldValidate: true, shouldDirty: true },
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-foreground">Add photos</h2>
        <p className="text-sm text-muted-foreground">
          Clear photos help drivers trust your listing. Add up to 6 — the first one is your cover
          photo.
        </p>
      </div>

      <div
        className={cn(
          "flex min-h-32 flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-6 text-center transition-colors",
          dragOver ? "border-primary bg-primary/5" : "border-border",
          slotsLeft <= 0 && "pointer-events-none opacity-50",
        )}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          handleFiles(e.dataTransfer.files);
        }}
      >
        <ImagePlus className="size-6 text-muted-foreground" aria-hidden="true" />
        <p className="text-sm text-foreground">Drag photos here, or tap to choose</p>
        <p className="text-xs text-muted-foreground">
          {slotsLeft > 0 ? `${slotsLeft} more can be added` : "You've added the maximum of 6"}
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => inputRef.current?.click()}
          disabled={slotsLeft <= 0}
        >
          Choose photos
        </Button>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          onChange={(e) => {
            if (e.target.files) handleFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </div>

      {photos.length > 0 || pending.length > 0 ? (
        <div className="relative">
          <Reorder.Group
            as="div"
            axis="x"
            values={photos}
            onReorder={handleReorder}
            className="grid grid-cols-2 gap-3 sm:grid-cols-3"
          >
            {photos.map((photo, index) => (
              <Reorder.Item
                key={photo.path}
                value={photo}
                as="div"
                layout
                drag={photos.length > 1 && !reduced}
                dragTransition={{ bounceStiffness: 400, bounceDamping: 40 }}
                whileDrag={{ scale: 1.05, zIndex: 10, cursor: "grabbing" }}
                className={cn(
                  "group relative aspect-square touch-none overflow-hidden rounded-xl border border-border bg-muted",
                  photos.length > 1 && "cursor-grab active:cursor-grabbing",
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photo.url} alt="" className="pointer-events-none size-full object-cover" draggable={false} />
                {index === 0 ? (
                  <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-xs font-medium text-primary-foreground">
                    <Star className="size-3 fill-current" /> Cover
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setCover(photo.path)}
                    className="absolute top-2 left-2 rounded-full bg-background/90 px-2 py-0.5 text-xs font-medium text-foreground opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100"
                  >
                    Set as cover
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => removePhoto(photo.path)}
                  aria-label="Remove photo"
                  className="absolute top-2 right-2 flex size-7 items-center justify-center rounded-full bg-background/90 text-foreground shadow-sm hover:bg-background"
                >
                  <X className="size-4" />
                </button>
              </Reorder.Item>
            ))}
            {pending.map((item) => (
              <div
                key={item.id}
                className="relative aspect-square overflow-hidden rounded-xl border border-border bg-muted"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.previewUrl} alt="" className="size-full object-cover opacity-50" />
                <div className="absolute inset-0 flex items-center justify-center bg-background/40">
                  <Loader2 className="size-6 animate-spin text-foreground" />
                </div>
              </div>
            ))}
          </Reorder.Group>
          {photos.length > 1 ? (
            <CoachPill
              id="host-wizard-drag-photos"
              text="Drag to reorder photos — the first one is your cover"
              className="absolute -top-10 left-0"
            />
          ) : null}
        </div>
      ) : null}

      <FieldError errors={[errors.photos]} />
    </div>
  );
}
