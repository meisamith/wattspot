"use client";

import { useState } from "react";
import Image from "next/image";
import { SpotPhotoFallback } from "@/components/shared/spot-photo-fallback";
import { cn } from "@/lib/utils";
import type { SpotType } from "@/types/database";

// A small, fixed neutral-grey placeholder shown while the real photo loads,
// then cross-faded out — the practical equivalent of a blur-up without
// needing a per-image blurDataURL (not viable for arbitrary remote photos).
export function SpotImage({
  src,
  alt,
  category,
  sizes,
  className,
  imageClassName,
}: {
  src: string | undefined;
  alt: string;
  category: SpotType;
  sizes?: string;
  className?: string;
  /** Extra classes for the <Image> itself (e.g. a hover-zoom transform) —
   * `className` only reaches the sized wrapper div. */
  imageClassName?: string;
}) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return <SpotPhotoFallback category={category} className={cn("size-full", className)} />;
  }

  return (
    <div className={cn("relative size-full overflow-hidden bg-muted", className)}>
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes ?? "(min-width: 1024px) 400px, 100vw"}
        className={cn(
          "object-cover transition-opacity duration-300",
          loaded ? "opacity-100" : "opacity-0",
          imageClassName,
        )}
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
      />
    </div>
  );
}
