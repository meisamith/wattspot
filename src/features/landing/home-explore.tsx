"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { toast } from "sonner";
import { Car, Loader2, LocateFixed, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ChipToggle } from "@/components/shared/chip-toggle";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { MapBottomSheet, type SheetSnap } from "@/components/shared/map-bottom-sheet";
import { ExploreSpotCardSkeleton, NearbySpotCardSkeleton } from "@/components/shared/skeletons";
import { ExploreSpotCard } from "@/features/explore/spot-card";
import { fetchSpotsInBounds, type ExploreSpot } from "@/features/explore/queries";
import { DEFAULT_FILTERS } from "@/features/explore/types";
import type { NearestAlternative } from "@/features/explore/spot-list";
import { BookingMiniBar } from "@/features/booking/booking-mini-bar";
import type { BookingWithSpot } from "@/features/booking/queries";
import { distanceKm, estimateDriveMinutes, type LatLngBounds } from "@/lib/geo";
import { cn } from "@/lib/utils";
import type { SpotType } from "@/types/database";
import { HomeSearchBar } from "./home-search-bar";
import { NearbySpotCard } from "./nearby-spot-card";

const ExploreMap = dynamic(() => import("@/features/explore/explore-map"), {
  ssr: false,
  loading: () => <Skeleton className="size-full rounded-none" />,
});

const MYSURU_CENTER: [number, number] = [12.2958, 76.6394];
const LOCATION_BOX_DEGREES = 0.03;
const PEEK_DEGREES = 0.16;

function boxAround(lat: number, lng: number): LatLngBounds {
  return {
    north: lat + LOCATION_BOX_DEGREES,
    south: lat - LOCATION_BOX_DEGREES,
    east: lng + LOCATION_BOX_DEGREES,
    west: lng - LOCATION_BOX_DEGREES,
  };
}

type Intent = "charge" | "park" | null;

export function HomeExplore({
  activeTrip = null,
  canExtend = false,
}: {
  activeTrip?: BookingWithSpot | null;
  canExtend?: boolean;
}) {
  const [intent, setIntent] = useState<Intent>(null);
  const [spots, setSpots] = useState<ExploreSpot[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastQueriedBounds, setLastQueriedBounds] = useState<LatLngBounds | null>(null);
  const [center, setCenter] = useState<[number, number]>(MYSURU_CENTER);
  const [zoom, setZoom] = useState(13);
  const [flyToken, setFlyToken] = useState(0);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [nearestAlternative, setNearestAlternative] = useState<NearestAlternative | null>(null);
  const [sheetSnap, setSheetSnap] = useState<SheetSnap>("half");
  const [sectionHeight, setSectionHeight] = useState(0);
  const [rowHeight, setRowHeight] = useState(0);
  const [forceSnapToken, setForceSnapToken] = useState(0);

  const requestIdRef = useRef(0);
  const altRequestIdRef = useRef(0);
  const initialFetchDoneRef = useRef(false);
  const sectionRef = useRef<HTMLElement>(null);
  const rowObserverRef = useRef<ResizeObserver | null>(null);

  // Measure the section's own rendered height (not window.innerHeight) so
  // the bottom sheet's peek/half/full targets are correct regardless of the
  // sticky header above it or mobile browser chrome resizing the viewport —
  // both of which make `100dvh` != `window.innerHeight`.
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      setSectionHeight(entry.contentRect.height);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Measure the swipeable card row's own natural height so the sheet's
  // "half" snap can fit it exactly, with no empty space below. A callback
  // ref (not a plain ref + one-time effect) because the row swaps between
  // a loading skeleton and the real content — genuinely different DOM
  // nodes — and a one-time effect would keep observing the detached node.
  const setRowRef = useCallback((el: HTMLDivElement | null) => {
    rowObserverRef.current?.disconnect();
    rowObserverRef.current = null;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setRowHeight(entry.contentRect.height));
    observer.observe(el);
    rowObserverRef.current = observer;
  }, []);

  const filters = useMemo(() => {
    const types: SpotType[] =
      intent === "charge" ? ["charger", "both"] : intent === "park" ? ["parking", "both"] : [];
    return { ...DEFAULT_FILTERS, types };
  }, [intent]);

  const refetch = useCallback(
    async (bounds: LatLngBounds) => {
      const requestId = ++requestIdRef.current;
      setLoading(true);
      setError(null);
      setLastQueriedBounds(bounds);
      try {
        const result = await fetchSpotsInBounds(bounds, filters);
        if (requestId !== requestIdRef.current) return;
        setSpots(result);
      } catch (err) {
        if (requestId !== requestIdRef.current) return;
        setError(err instanceof Error ? err.message : "Couldn't load spots nearby. Please try again.");
      } finally {
        if (requestId === requestIdRef.current) setLoading(false);
      }
    },
    [filters],
  );

  useEffect(() => {
    if (!lastQueriedBounds) return;
    refetch(lastQueriedBounds);
    // Only the intent chip should trigger this refetch, reusing whatever
    // bounds are already on screen — not `refetch` itself (it changes
    // identity whenever filters do).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [intent]);

  // Whenever the current view comes back empty, quietly peek at a much wider
  // area (same filters) just to name the nearest place that *does* have
  // matches — mirrors ExploreView's identical behaviour on /explore.
  useEffect(() => {
    if (loading || error || spots.length > 0 || !lastQueriedBounds) {
      setNearestAlternative(null);
      return;
    }
    const requestId = ++altRequestIdRef.current;
    const originLat = userLocation?.lat ?? (lastQueriedBounds.north + lastQueriedBounds.south) / 2;
    const originLng = userLocation?.lng ?? (lastQueriedBounds.east + lastQueriedBounds.west) / 2;
    const widerBounds: LatLngBounds = {
      north: Math.max(lastQueriedBounds.north, originLat + PEEK_DEGREES),
      south: Math.min(lastQueriedBounds.south, originLat - PEEK_DEGREES),
      east: Math.max(lastQueriedBounds.east, originLng + PEEK_DEGREES),
      west: Math.min(lastQueriedBounds.west, originLng - PEEK_DEGREES),
    };

    fetchSpotsInBounds(widerBounds, filters)
      .then((result) => {
        if (requestId !== altRequestIdRef.current) return;
        if (result.length === 0) {
          setNearestAlternative(null);
          return;
        }
        const withDistance = result
          .map((s) => ({ spot: s, d: distanceKm(originLat, originLng, s.lat, s.lng) }))
          .sort((a, b) => a.d - b.d);
        const nearest = withDistance[0];
        const locality = nearest.spot.locality ?? nearest.spot.city;
        const count = withDistance.filter((x) => (x.spot.locality ?? x.spot.city) === locality).length;
        setNearestAlternative({ locality, count, distanceKm: nearest.d, lat: nearest.spot.lat, lng: nearest.spot.lng });
      })
      .catch(() => {
        if (requestId === altRequestIdRef.current) setNearestAlternative(null);
      });
  }, [loading, error, spots.length, lastQueriedBounds, filters, userLocation]);

  function handleInitialBounds(bounds: LatLngBounds) {
    if (initialFetchDoneRef.current) return;
    initialFetchDoneRef.current = true;
    refetch(bounds);
  }

  function handleLocationPicked(lat: number, lng: number) {
    setCenter([lat, lng]);
    setZoom(14);
    setFlyToken((t) => t + 1);
    refetch(boxAround(lat, lng));
  }

  function handleViewAlternative() {
    if (!nearestAlternative) return;
    setCenter([nearestAlternative.lat, nearestAlternative.lng]);
    setZoom(14);
    setFlyToken((t) => t + 1);
    refetch(boxAround(nearestAlternative.lat, nearestAlternative.lng));
  }

  function handleUseMyLocation() {
    if (!navigator.geolocation) {
      toast.error("Location isn't available", {
        description: "Your browser doesn't support this. Try searching for a place instead.",
      });
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false);
        const { latitude, longitude } = position.coords;
        setUserLocation({ lat: latitude, lng: longitude });
        setCenter([latitude, longitude]);
        setZoom(14);
        setFlyToken((t) => t + 1);
        refetch(boxAround(latitude, longitude));
      },
      () => {
        setLocating(false);
        toast.error("Couldn't get your location", {
          description: "Please allow location access, or search for a place instead.",
        });
      },
      { enableHighAccuracy: true, timeout: 8000 },
    );
  }

  function toggleIntent(value: "charge" | "park") {
    setIntent((current) => (current === value ? null : value));
  }

  // Tapping a card both selects it (highlighting its pin) and pans the map
  // to centre on it, without changing zoom.
  function handleSelectSpot(spot: ExploreSpot) {
    setSelectedId(spot.id);
    setCenter([spot.lat, spot.lng]);
    setFlyToken((t) => t + 1);
  }

  // Tapping a pin selects it (same as a card) and, if the sheet is
  // currently collapsed to peek (no cards showing at all), expands it to
  // half so the now-highlighted card is actually visible.
  function handleMapSelect(spotId: string) {
    setSelectedId(spotId);
    if (sheetSnap === "peek") {
      setForceSnapToken((t) => t + 1);
    }
  }

  // Whenever selection changes (from a pin tap or a card tap), scroll
  // whichever card list is currently visible so that card is in view —
  // harmless no-op if it's a card tap and already in view, and skips the
  // desktop-list's duplicate markup when it's hidden (zero-size, so
  // scrollIntoView on it would be a no-op anyway, but checking avoids a
  // pointless smooth-scroll animation firing on a display:none element).
  useEffect(() => {
    if (!selectedId) return;
    const matches = document.querySelectorAll(`[data-spot-id="${selectedId}"]`);
    matches.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) return;
      el.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
    });
  }, [selectedId]);

  const countLabel = loading ? "Finding spots…" : `${spots.length} spot${spots.length === 1 ? "" : "s"} near you`;

  // Distance always shows on cards — fall back to the map's current centre
  // when the driver hasn't shared (or picked) a location yet.
  const distanceOrigin = userLocation ?? { lat: center[0], lng: center[1] };

  // "row" — the horizontal swipeable cards shown at peek/half on mobile.
  // "list" — the vertical scrolling list shown at full on mobile, and
  // always on the desktop column.
  function renderList(variant: "row" | "list") {
    if (error) {
      return (
        <ErrorState
          className={variant === "row" ? "mx-4" : undefined}
          title="Couldn't load nearby spots"
          description={error}
          onRetry={() => lastQueriedBounds && refetch(lastQueriedBounds)}
        />
      );
    }

    if (loading && spots.length === 0) {
      return variant === "row" ? (
        <div
          ref={setRowRef}
          className="flex gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {Array.from({ length: 3 }).map((_, i) => (
            <NearbySpotCardSkeleton key={i} />
          ))}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <ExploreSpotCardSkeleton key={i} />
          ))}
        </div>
      );
    }

    if (!loading && spots.length === 0) {
      return (
        <EmptyState
          className={variant === "row" ? "mx-4" : undefined}
          title={nearestAlternative ? "No spots right here" : "No spots in this area yet"}
          description={
            nearestAlternative
              ? `${nearestAlternative.count} spot${nearestAlternative.count === 1 ? "" : "s"} in ${nearestAlternative.locality}, about ${estimateDriveMinutes(nearestAlternative.distanceKm)} min away.`
              : "Try searching a different locality, or switch what you're looking for."
          }
          action={
            nearestAlternative ? (
              <Button variant="outline" onClick={handleViewAlternative}>
                View {nearestAlternative.locality}
              </Button>
            ) : undefined
          }
        />
      );
    }

    return variant === "row" ? (
      <div
        ref={setRowRef}
        className="flex gap-3 overflow-x-auto px-4 pb-1 snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {spots.map((spot) => (
          <NearbySpotCard
            key={spot.id}
            spot={spot}
            distanceKm={distanceKm(distanceOrigin.lat, distanceOrigin.lng, spot.lat, spot.lng)}
            selected={spot.id === selectedId}
            onSelect={() => handleSelectSpot(spot)}
            onHoverChange={(hovering) => setHoveredId(hovering ? spot.id : null)}
          />
        ))}
      </div>
    ) : (
      <div className="flex flex-col gap-3">
        {spots.map((spot) => (
          <ExploreSpotCard
            key={spot.id}
            spot={spot}
            distanceKm={distanceKm(distanceOrigin.lat, distanceOrigin.lng, spot.lat, spot.lng)}
            selected={spot.id === selectedId}
            onSelect={() => handleSelectSpot(spot)}
            onHoverChange={(hovering) => setHoveredId(hovering ? spot.id : null)}
          />
        ))}
      </div>
    );
  }

  const overlayHidden = sheetSnap === "full";

  return (
    <section
      ref={sectionRef}
      className="relative h-[calc(100dvh-4rem-1px)] min-h-[560px] overflow-hidden lg:grid lg:min-h-[640px] lg:grid-cols-[minmax(380px,440px)_1fr]"
    >
      <div className="absolute inset-0 z-0 lg:static lg:col-start-2 lg:row-start-1">
        <ExploreMap
          spots={spots}
          selectedId={selectedId}
          hoveredId={hoveredId}
          onSelect={handleMapSelect}
          onHover={setHoveredId}
          center={center}
          zoom={zoom}
          flyToken={flyToken}
          lastQueriedBounds={lastQueriedBounds}
          onSearchThisArea={refetch}
          onInitialBounds={handleInitialBounds}
          userLocation={userLocation}
        />
        <button
          type="button"
          onClick={handleUseMyLocation}
          disabled={locating}
          aria-label="Use my current location"
          className={cn(
            "absolute right-4 bottom-[196px] z-10 flex size-11 select-none items-center justify-center rounded-full bg-card shadow-lg shadow-black/15 transition-opacity disabled:opacity-60 lg:z-[900] lg:bottom-6",
            overlayHidden && "hidden lg:flex",
          )}
        >
          {locating ? (
            <Loader2 className="size-[18px] animate-spin text-primary" aria-hidden="true" />
          ) : (
            <LocateFixed className="size-[18px] text-primary" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Overlay wrapper: pointer-events-none so the "empty" space between
          the search bar and the sheet lets drag/pinch/click reach the map
          underneath — only the two real overlay pieces re-enable it. On
          desktop this becomes the real (non-overlay) left column, so the
          whole thing goes back to normal pointer-events. */}
      <div className="pointer-events-none relative z-10 h-full lg:pointer-events-auto lg:static lg:col-start-1 lg:row-start-1 lg:flex lg:flex-col lg:overflow-hidden lg:border-r lg:border-border lg:bg-background">
        <div className="hidden lg:block lg:px-8 lg:pt-10 lg:pb-6">
          <h1 className="text-display font-semibold text-balance text-foreground">
            Parking and EV charging, from people nearby.
          </h1>
          <p className="mt-3 text-balance text-muted-foreground">
            Book a driveway, office spot or home charger by the hour in Mysuru and Bengaluru — pay
            online, no calls needed.
          </p>
        </div>

        {/* Search bar and chips stack with a flat 8px gap — flexbox, not
            margins, so they can never overlap each other. Hidden at the
            sheet's full height so nothing floats over the vertical list. */}
        <div
          className={cn(
            "pointer-events-none absolute inset-x-4 top-4 z-30 flex flex-col gap-2 lg:static lg:inset-auto lg:flex lg:px-8",
            overlayHidden && "hidden lg:flex",
          )}
        >
          <div className="pointer-events-auto">
            <HomeSearchBar center={{ lat: center[0], lng: center[1] }} onLocationPicked={handleLocationPicked} />
          </div>
          <div className="pointer-events-auto flex gap-2">
            <ChipToggle
              selected={intent === "charge"}
              onClick={() => toggleIntent("charge")}
              className={cn(
                "select-none shadow-md shadow-black/10",
                intent === "charge" ? "border-primary bg-primary text-primary-foreground" : "bg-card",
              )}
            >
              <Zap className="size-[15px]" aria-hidden="true" />
              Charge
            </ChipToggle>
            <ChipToggle
              selected={intent === "park"}
              onClick={() => toggleIntent("park")}
              className={cn(
                "select-none shadow-md shadow-black/10",
                intent === "park" ? "border-primary bg-primary text-primary-foreground" : "bg-card",
              )}
            >
              <Car className="size-[15px]" aria-hidden="true" />
              Park
            </ChipToggle>
          </div>
        </div>

        <div className="pointer-events-auto contents lg:hidden">
          <MapBottomSheet
            initialSnap="half"
            containerHeight={sectionHeight}
            fitRowHeight={rowHeight}
            onSnapChange={setSheetSnap}
            forceSnap="half"
            forceSnapToken={forceSnapToken}
            topBar={
              activeTrip && sheetSnap !== "full" ? (
                <BookingMiniBar booking={activeTrip} canExtend={canExtend} />
              ) : null
            }
            header={<p className="px-4 pb-2.5 text-sm font-medium text-muted-foreground">{countLabel}</p>}
          >
            {sheetSnap === "full" ? (
              <div className="px-4">
                {renderList("list")}
                <div className="pt-2 text-center">
                  <Link
                    href="/how-it-works"
                    className="text-sm font-medium text-primary hover:underline"
                  >
                    How it works
                  </Link>
                </div>
              </div>
            ) : (
              renderList("row")
            )}
          </MapBottomSheet>
        </div>

        <div className="hidden lg:block lg:flex-1 lg:overflow-y-auto lg:px-8 lg:pb-8">
          <p className="pb-3 text-sm font-medium text-muted-foreground">{countLabel}</p>
          {renderList("list")}
        </div>
      </div>
    </section>
  );
}
