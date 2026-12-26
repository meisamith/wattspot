"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Camera, Loader2, Bike, Car } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Field, FieldGroup, FieldLabel, FieldError, FieldDescription } from "@/components/ui/field";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { AsyncButton, type AsyncButtonStatus } from "@/components/shared/async-button";
import { VehiclePickerList } from "@/components/shared/vehicle-picker";
import { uploadImage } from "@/lib/upload-client";
import { getInitials } from "@/lib/utils";
import { findVehicle } from "@/lib/vehicles";
import { profileSchema, type ProfileInput } from "@/features/auth/schemas";
import { updateProfileAction, updateAvatarAction, updateVehicleAction } from "@/features/auth/actions";

const MAX_AVATAR_BYTES = 5 * 1024 * 1024;

export function ProfileForm({
  email,
  fullName,
  phone,
  avatarUrl,
  vehicleModel,
}: {
  email: string;
  fullName: string;
  phone: string;
  avatarUrl: string | null;
  vehicleModel: string | null;
}) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [avatar, setAvatar] = useState(avatarUrl);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [saveStatus, setSaveStatus] = useState<AsyncButtonStatus>("idle");
  const [vehicleDialogOpen, setVehicleDialogOpen] = useState(false);
  const [vehicleDraft, setVehicleDraft] = useState(vehicleModel);
  const [savingVehicle, setSavingVehicle] = useState(false);
  const vehicle = findVehicle(vehicleModel);
  const VehicleIcon = vehicle?.category === "2W" ? Bike : Car;

  async function handleSaveVehicle() {
    if (!vehicleDraft) return;
    setSavingVehicle(true);
    const result = await updateVehicleAction({ vehicleModel: vehicleDraft });
    setSavingVehicle(false);

    if (!result.ok) {
      toast.error("Couldn't save your vehicle", { description: result.error });
      return;
    }

    toast.success("Vehicle updated");
    setVehicleDialogOpen(false);
    router.refresh();
  }

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<ProfileInput>({
    resolver: zodResolver(profileSchema),
    defaultValues: { fullName, phone },
  });

  const currentName = watch("fullName") || fullName;

  async function onSubmit(values: ProfileInput) {
    setSaveStatus("loading");
    const result = await updateProfileAction(values);

    if (!result.ok) {
      setSaveStatus("error");
      toast.error("Couldn't save your profile", { description: result.error });
      return;
    }

    setSaveStatus("success");
    toast.success("Profile updated");
    router.refresh();
    setTimeout(() => setSaveStatus("idle"), 1200);
  }

  async function handleAvatarChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please choose an image file.");
      return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      toast.error("That image is too large", { description: "Please choose one under 5MB." });
      return;
    }

    setUploadingAvatar(true);

    let uploaded: { url: string };
    try {
      uploaded = await uploadImage(file, "avatar");
    } catch (err) {
      setUploadingAvatar(false);
      toast.error("Couldn't upload photo", {
        description: err instanceof Error ? err.message : "Please try again.",
      });
      return;
    }

    const publicUrl = `${uploaded.url}?t=${Date.now()}`;
    const result = await updateAvatarAction(publicUrl);
    setUploadingAvatar(false);

    if (!result.ok) {
      toast.error("Couldn't save your photo", { description: result.error });
      return;
    }

    setAvatar(publicUrl);
    toast.success("Photo updated");
    router.refresh();
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-4">
        <div className="relative">
          <Avatar size="lg" className="size-20">
            <AvatarImage src={avatar ?? undefined} alt="" />
            <AvatarFallback className="text-xl">{getInitials(currentName)}</AvatarFallback>
          </Avatar>
          <Button
            type="button"
            variant="secondary"
            size="icon-sm"
            className="absolute -right-1 -bottom-1 rounded-full shadow-sm"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploadingAvatar}
            aria-label="Change photo"
          >
            {uploadingAvatar ? (
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Camera className="size-3.5" aria-hidden="true" />
            )}
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={handleAvatarChange}
            aria-label="Upload profile photo"
          />
        </div>
        <div>
          <p className="font-medium text-foreground">{currentName || "Your name"}</p>
          <p className="text-sm text-muted-foreground">{email}</p>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-4">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <VehicleIcon className="size-4.5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-medium text-foreground">Your vehicle</p>
            <p className="truncate text-sm text-muted-foreground">
              {vehicle ? vehicle.label : "Not set — add it so spots can show if they fit"}
            </p>
          </div>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="shrink-0"
          onClick={() => {
            setVehicleDraft(vehicleModel);
            setVehicleDialogOpen(true);
          }}
        >
          {vehicle ? "Change" : "Add"}
        </Button>
      </div>

      <Dialog open={vehicleDialogOpen} onOpenChange={setVehicleDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>What do you drive?</DialogTitle>
            <DialogDescription>
              We&apos;ll use this to show &quot;Fits your {vehicle?.shortLabel ?? "vehicle"}&quot; on spots, and
              estimate charging time — no connector questions.
            </DialogDescription>
          </DialogHeader>
          <VehiclePickerList value={vehicleDraft} onChange={setVehicleDraft} autoFocus />
          <Button onClick={handleSaveVehicle} disabled={!vehicleDraft || savingVehicle} size="lg">
            {savingVehicle ? "Saving…" : "Save vehicle"}
          </Button>
        </DialogContent>
      </Dialog>

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="fullName">Full name</FieldLabel>
            <Input
              id="fullName"
              className="h-11"
              autoComplete="name"
              aria-invalid={!!errors.fullName}
              {...register("fullName")}
            />
            <FieldError errors={[errors.fullName]} />
          </Field>

          <Field>
            <FieldLabel htmlFor="phone">Phone number</FieldLabel>
            <Input
              id="phone"
              type="tel"
              className="h-11"
              autoComplete="tel"
              placeholder="98765 43210"
              aria-invalid={!!errors.phone}
              {...register("phone")}
            />
            <FieldDescription>
              Shared with a host or driver only once you have a booking together.
            </FieldDescription>
            <FieldError errors={[errors.phone]} />
          </Field>

          <div>
            <AsyncButton
              type="submit"
              size="lg"
              status={saveStatus}
              onErrorSettled={() => setSaveStatus("idle")}
              idleLabel="Save changes"
              loadingLabel="Saving…"
              successLabel="Saved"
            />
          </div>
        </FieldGroup>
      </form>
    </div>
  );
}
