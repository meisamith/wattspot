import { Star } from "lucide-react";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { getInitials } from "@/lib/utils";
import type { ReviewWithAuthor } from "./queries";

export function SpotReviewsSection({
  avgRating,
  reviewCount,
  reviews,
}: {
  avgRating: number;
  reviewCount: number;
  reviews: ReviewWithAuthor[];
}) {
  return (
    <div className="space-y-4">
      <h2 className="flex items-center gap-2 text-lg font-semibold text-foreground">
        {reviewCount > 0 ? (
          <>
            <Star className="size-5 fill-current text-warning" aria-hidden="true" />
            {avgRating.toFixed(1)} · {reviewCount} review{reviewCount > 1 ? "s" : ""}
          </>
        ) : (
          "Reviews"
        )}
      </h2>

      {reviews.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No reviews yet. Be the first to book and leave one.
        </p>
      ) : (
        <div className="space-y-4">
          {reviews.map((review) => (
            <div key={review.id} className="space-y-1.5 border-b border-border pb-4 last:border-0">
              <div className="flex items-center gap-2">
                <Avatar size="sm">
                  <AvatarImage src={review.author?.avatar_url ?? undefined} alt="" />
                  <AvatarFallback>{getInitials(review.author?.full_name) || "?"}</AvatarFallback>
                </Avatar>
                <p className="text-sm font-medium text-foreground">
                  {review.author?.full_name || "A driver"}
                </p>
                <span className="flex items-center gap-0.5 text-xs text-muted-foreground">
                  <Star className="size-3 fill-current text-warning" aria-hidden="true" />
                  {review.rating}
                </span>
              </div>
              {review.comment ? (
                <p className="text-sm text-muted-foreground">{review.comment}</p>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
