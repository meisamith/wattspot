"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { SpotPhotoFallback } from "@/components/shared/spot-photo-fallback";
import { SpotImage } from "@/components/shared/spot-image";
import { cn } from "@/lib/utils";
import type { SpotType } from "@/types/database";

export function SpotGallery({ photos, category, title }: { photos: string[]; category: SpotType; title: string }) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  if (photos.length === 0) {
    return (
      <div className="overflow-hidden rounded-xl">
        <SpotPhotoFallback category={category} className="aspect-video w-full sm:aspect-[21/9]" />
      </div>
    );
  }

  return (
    <>
      {/* Mobile: swipeable, scroll-snap carousel */}
      <div className="sm:hidden">
        <div className="flex snap-x snap-mandatory gap-2 overflow-x-auto rounded-xl [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {photos.map((url, i) => (
            <button
              key={url + i}
              type="button"
              onClick={() => setLightboxIndex(i)}
              className="aspect-video w-full shrink-0 snap-center overflow-hidden rounded-xl"
            >
              <SpotImage
                src={url}
                alt={`${title} photo ${i + 1} of ${photos.length}`}
                category={category}
                sizes="100vw"
              />
            </button>
          ))}
        </div>
        <p className="mt-2 text-center text-xs text-muted-foreground">
          Swipe for more · {photos.length} photo{photos.length === 1 ? "" : "s"}
        </p>
      </div>

      {/* Desktop: Airbnb-style grid */}
      <div className="hidden gap-2 sm:grid sm:aspect-[21/9] sm:grid-cols-4 sm:grid-rows-2">
        <button
          type="button"
          onClick={() => setLightboxIndex(0)}
          className="col-span-2 row-span-2 overflow-hidden rounded-l-xl"
        >
          <SpotImage
            src={photos[0]}
            alt={`${title} photo 1 of ${photos.length}`}
            category={category}
            sizes="(min-width: 1024px) 512px, 50vw"
            imageClassName="transition-transform hover:scale-105"
          />
        </button>
        {Array.from({ length: 4 }).map((_, i) => {
          const photoIndex = i + 1;
          const url = photos[photoIndex];
          const isLast = i === 3;
          return (
            <button
              key={i}
              type="button"
              onClick={() => url && setLightboxIndex(photoIndex)}
              disabled={!url}
              className={cn(
                "relative overflow-hidden",
                i === 1 && "rounded-tr-xl",
                isLast && "rounded-br-xl",
              )}
            >
              {url ? (
                <>
                  <SpotImage
                    src={url}
                    alt={`${title} photo ${photoIndex + 1} of ${photos.length}`}
                    category={category}
                    sizes="25vw"
                    imageClassName="transition-transform hover:scale-105"
                  />
                  {isLast && photos.length > 5 ? (
                    <span className="absolute inset-0 flex items-center justify-center bg-black/50 text-sm font-medium text-white">
                      +{photos.length - 5} more
                    </span>
                  ) : null}
                </>
              ) : (
                <SpotPhotoFallback category={category} className="size-full" />
              )}
            </button>
          );
        })}
      </div>

      <Dialog open={lightboxIndex !== null} onOpenChange={(open) => !open && setLightboxIndex(null)}>
        <DialogContent
          showCloseButton={false}
          className="h-dvh max-w-none rounded-none bg-black/95 p-0 sm:h-[90vh] sm:max-w-4xl sm:rounded-xl"
        >
          {lightboxIndex !== null ? (
            <div className="relative flex size-full items-center justify-center">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setLightboxIndex(null)}
                aria-label="Close gallery"
                className="absolute top-3 right-3 z-10 text-white hover:bg-white/10 hover:text-white"
              >
                <X />
              </Button>

              {photos.length > 1 ? (
                <>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Previous photo"
                    onClick={() => setLightboxIndex((i) => (i === null ? 0 : (i - 1 + photos.length) % photos.length))}
                    className="absolute left-2 z-10 text-white hover:bg-white/10 hover:text-white"
                  >
                    <ChevronLeft />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Next photo"
                    onClick={() => setLightboxIndex((i) => (i === null ? 0 : (i + 1) % photos.length))}
                    className="absolute right-2 z-10 text-white hover:bg-white/10 hover:text-white"
                  >
                    <ChevronRight />
                  </Button>
                </>
              ) : null}

              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photos[lightboxIndex]}
                alt={`${title} photo ${lightboxIndex + 1} of ${photos.length}`}
                className="max-h-full max-w-full object-contain"
              />

              <p className="absolute bottom-3 text-sm text-white/80">
                {lightboxIndex + 1} / {photos.length}
              </p>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
