import { Star, ShieldCheck } from "lucide-react";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { getInitials } from "@/lib/utils";
import { formatMonthYear } from "@/lib/datetime";
import type { PublicProfileRow, SpotRow } from "@/types/database";

function firstName(fullName: string | null): string {
  if (!fullName) return "This host";
  return fullName.trim().split(/\s+/)[0];
}

export function SpotHostCard({ host, spot }: { host: PublicProfileRow | null; spot: SpotRow }) {
  return (
    <div className="flex items-center gap-3">
      <Avatar size="lg">
        <AvatarImage src={host?.avatar_url ?? undefined} alt="" />
        <AvatarFallback>{getInitials(host?.full_name) || "?"}</AvatarFallback>
      </Avatar>
      <div className="space-y-0.5">
        <p className="font-medium text-foreground">Hosted by {firstName(host?.full_name ?? null)}</p>
        <p className="text-sm text-muted-foreground">Hosting since {formatMonthYear(spot.created_at)}</p>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm text-muted-foreground">
          {spot.review_count > 0 ? (
            <span className="flex items-center gap-1">
              <Star className="size-3.5 fill-current text-warning" aria-hidden="true" />
              {spot.avg_rating.toFixed(1)} ({spot.review_count})
            </span>
          ) : null}
          <span className="flex items-center gap-1">
            <ShieldCheck className="size-3.5 text-primary" aria-hidden="true" />
            Confirms instantly
          </span>
        </div>
      </div>
    </div>
  );
}
