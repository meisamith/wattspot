"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { MapPin, Pencil, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { HoldToConfirmButton } from "@/components/shared/hold-to-confirm-button";
import { toggleSpotActiveAction, deleteSpotAction } from "@/features/host/actions";
import { SpotImage } from "@/components/shared/spot-image";
import type { SpotRow } from "@/types/database";

const CATEGORY_LABEL: Record<SpotRow["spot_type"], string> = {
  parking: "Parking",
  charger: "EV charger",
  both: "Parking + charger",
};

export function SpotCard({ spot }: { spot: SpotRow }) {
  const router = useRouter();
  const [toggling, setToggling] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [isActive, setIsActive] = useState(spot.is_active);

  async function handleToggle(checked: boolean) {
    setToggling(true);
    const result = await toggleSpotActiveAction(spot.id, checked);
    setToggling(false);

    if (!result.ok) {
      toast.error("Couldn't update your listing", { description: result.error });
      return;
    }

    setIsActive(checked);
    toast.success(checked ? "Listing resumed" : "Listing paused");
    router.refresh();
  }

  async function handleDelete() {
    setDeleting(true);
    const result = await deleteSpotAction(spot.id);
    setDeleting(false);

    if (!result.ok) {
      toast.error("Couldn't delete your listing", { description: result.error });
      return;
    }

    toast.success("Listing deleted");
    router.refresh();
  }

  return (
    <Card className="overflow-hidden ring-1 ring-foreground/10">
      <div className="relative aspect-video w-full bg-muted">
        <SpotImage
          src={spot.photos[0]}
          alt=""
          category={spot.spot_type}
          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
        />
        <Badge className="absolute top-3 left-3 bg-background text-foreground">
          {CATEGORY_LABEL[spot.spot_type]}
        </Badge>
        <Badge
          className="absolute top-3 right-3"
          variant={isActive ? "default" : "secondary"}
        >
          {isActive ? "Active" : "Paused"}
        </Badge>
      </div>
      <CardContent className="space-y-3 pt-4">
        <div>
          <h3 className="line-clamp-1 font-semibold text-foreground">{spot.title}</h3>
          <p className="flex items-center gap-1 text-sm text-muted-foreground">
            <MapPin className="size-3.5 shrink-0" />
            <span className="line-clamp-1">
              {[spot.locality, spot.city].filter(Boolean).join(", ")}
            </span>
          </p>
        </div>

        <p className="font-semibold text-foreground">₹{spot.price_per_hour}/hr</p>

        <div className="flex items-center justify-between gap-2 border-t border-border pt-3">
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <Switch checked={isActive} onCheckedChange={handleToggle} disabled={toggling} />
            {isActive ? "Active" : "Paused"}
          </label>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon-sm" asChild aria-label="Edit listing">
              <Link href={`/host/spots/${spot.id}/edit`}>
                <Pencil className="size-4" />
              </Link>
            </Button>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Delete listing"
                  className="text-destructive hover:text-destructive"
                >
                  <Trash2 className="size-4" />
                </Button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-72">
                <p id={`delete-consequence-${spot.id}`} className="text-sm text-foreground">
                  &quot;{spot.title}&quot; and its booking history will be permanently removed.
                  This can&apos;t be undone.
                </p>
                <HoldToConfirmButton
                  label="Hold to delete listing"
                  holdingLabel="Keep holding…"
                  onConfirm={handleDelete}
                  pending={deleting}
                  descriptionId={`delete-consequence-${spot.id}`}
                />
              </PopoverContent>
            </Popover>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
