"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Map as MapIcon, List as ListIcon, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { CoachPill } from "@/components/shared/coach-pill";
import { useMediaQuery } from "@/lib/use-media-query";
import { TRANSITION } from "@/lib/motion";
import { distanceKm, type LatLngBounds } from "@/lib/geo";
import { ExploreSearchBar } from "./search-bar";
import { ExploreFiltersBar } from "./filters-bar";
import { ActiveFilterChips } from "./active-filter-chips";
import { SortSelect } from "./sort-select";
import { ExploreSpotList, type NearestAlternative } from "./spot-list";
import { ExploreSpotCard } from "./spot-card";
import { fetchSpotsInBounds, type ExploreSpot } from "./queries";
import { parseFilters, filtersToSearchParams, countActiveFilters } from "./url-filters";
import { DEFAULT_FILTERS, type ExploreFilters } from "./types";
import type { VehicleProfile } from "@/lib/vehicles";
import type { ConnectorType, VehicleType } from "@/types/database";

const ExploreMap = dynamic(() => import("./explore-map"), {
  ssr: false,
  loading: () => <Skeleton className="size-full" />,
});

const MYSURU_CENTER: [number, number] = [12.2958, 76.6394];
const LOCATION_BOX_DEGREES = 0.03;

function boxAround(lat: number, lng: number): LatLngBounds {
  return {
    north: lat + LOCATION_BOX_DEGREES,
    south: lat - LOCATION_BOX_DEGREES,
    east: lng + LOCATION_BOX_DEGREES,
    west: lng - LOCATION_BOX_DEGREES,
  };
}

export function ExploreView({
  savedVehicle,
  savedConnector,
  viewerVehicle = null,
}: {
  savedVehicle?: VehicleType | null;
  savedConnector?: ConnectorType | null;
  viewerVehicle?: VehicleProfile | null;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const isDesktop = useMediaQuery("(min-width: 1024px)");

  const filters = useMemo(() => parseFilters(searchParams), [searchParams]);
  const activeCount = countActiveFilters(filters);

  // A locality picked (or "Use my location") on the landing hero search
  // arrives as ?lat=&lng= — use it as the initial map centre instead of
  // Mysuru's default, so the first render already shows the right area.
  // Number(null) coerces to 0 (a "valid" finite number), so the param must
  // be checked for presence before converting — otherwise a missing param
  // silently becomes a location at (0, 0), off the coast of Africa.
  const latParam = searchParams.get("lat");
  const lngParam = searchParams.get("lng");
  const initialLat = latParam !== null ? Number(latParam) : NaN;
  const initialLng = lngParam !== null ? Number(lngParam) : NaN;
  const hasInitialLocation = Number.isFinite(initialLat) && Number.isFinite(initialLng);

  const [spots, setSpots] = useState<ExploreSpot[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastQueriedBounds, setLastQueriedBounds] = useState<LatLngBounds | null>(null);

  const [center, setCenter] = useState<[number, number]>(
    hasInitialLocation ? [initialLat, initialLng] : MYSURU_CENTER,
  );
  const [zoom, setZoom] = useState(hasInitialLocation ? 14 : 13);
  const [flyToken, setFlyToken] = useState(0);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(
    hasInitialLocation ? { lat: initialLat, lng: initialLng } : null,
  );

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [mobileView, setMobileView] = useState<"map" | "list">("list");

  // Guards against out-of-order responses: if an older request (e.g. the
  // initial unfiltered load) resolves after a newer one (e.g. after the user
  // already applied a filter), it must not clobber the newer result.
  const requestIdRef = useRef(0);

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
        setError(err instanceof Error ? err.message : "Couldn't load spots. Please try again.");
      } finally {
        if (requestId === requestIdRef.current) setLoading(false);
      }
    },
    [filters],
  );

  const filterKey = JSON.stringify({
    types: filters.types,
    connectors: filters.connectors,
    vehicles: filters.vehicles,
    maxPrice: filters.maxPrice,
    availableNow: filters.availableNow,
  });

  useEffect(() => {
    if (!lastQueriedBounds) return;
    refetch(lastQueriedBounds);
    // Only the filter *values* should trigger this, using whatever bounds are
    // already on screen — not `refetch` itself (it changes whenever filters do).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterKey]);

  function updateFilters(patch: Partial<ExploreFilters>) {
    const next = { ...filters, ...patch };
    const params = filtersToSearchParams(next);
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  function clearAllFilters() {
    setAutoDroppedPrefs(null);
    const params = filtersToSearchParams({ ...DEFAULT_FILTERS, sort: filters.sort });
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  // The driver's saved vehicle/connector pre-fill the filters on a totally
  // blank first load — but only once confirmed non-empty. Committing them to
  // the URL immediately would be fragile: a URL change here re-runs the
  // server-fetched /explore page, which remounts this whole component and
  // wipes any in-memory "check if this was empty" flag before the first
  // fetch even resolves. So the trial runs purely in memory first; the URL
  // (and its chips) is only ever written to once we know it isn't a dead end.
  const [autoDroppedPrefs, setAutoDroppedPrefs] = useState<{
    vehicles: VehicleType[];
    connectors: ConnectorType[];
  } | null>(null);

  async function trialSavedDefaults(bounds: LatLngBounds, trialFilters: ExploreFilters) {
    const requestId = ++requestIdRef.current;
    setLoading(true);
    setError(null);
    setLastQueriedBounds(bounds);
    try {
      const result = await fetchSpotsInBounds(bounds, trialFilters);
      if (requestId !== requestIdRef.current) return;

      if (result.length > 0) {
        setSpots(result);
        updateFilters({ vehicles: trialFilters.vehicles, connectors: trialFilters.connectors });
        return;
      }

      // No matches with the saved prefs — show everything instead, with an
      // undo banner, rather than a silent empty page.
      setAutoDroppedPrefs({ vehicles: trialFilters.vehicles, connectors: trialFilters.connectors });
      const fallback = await fetchSpotsInBounds(bounds, filters);
      if (requestId !== requestIdRef.current) return;
      setSpots(fallback);
    } catch (err) {
      if (requestId !== requestIdRef.current) return;
      setError(err instanceof Error ? err.message : "Couldn't load spots. Please try again.");
    } finally {
      if (requestId === requestIdRef.current) setLoading(false);
    }
  }

  function handleUndoAutoDrop() {
    if (!autoDroppedPrefs) return;
    updateFilters(autoDroppedPrefs);
    setAutoDroppedPrefs(null);
  }

  const initialFetchDoneRef = useRef(false);

  function handleInitialBounds(bounds: LatLngBounds) {
    if (initialFetchDoneRef.current) return;
    initialFetchDoneRef.current = true;

    if (searchParams.toString().length === 0 && (savedVehicle || savedConnector)) {
      trialSavedDefaults(bounds, {
        ...filters,
        vehicles: savedVehicle ? [savedVehicle] : [],
        connectors: savedConnector ? [savedConnector] : [],
      });
      return;
    }

    refetch(bounds);
  }

  function handleLocationPicked(lat: number, lng: number, _label: string, isMyLocation: boolean) {
    setCenter([lat, lng]);
    setZoom(14);
    setFlyToken((t) => t + 1);
    if (isMyLocation) setUserLocation({ lat, lng });
    refetch(boxAround(lat, lng));
  }

  function handleZoomOut() {
    if (!lastQueriedBounds) return;
    const latPad = (lastQueriedBounds.north - lastQueriedBounds.south) * 0.6;
    const lngPad = (lastQueriedBounds.east - lastQueriedBounds.west) * 0.6;
    setZoom((z) => Math.max(11, z - 2));
    setFlyToken((t) => t + 1);
    refetch({
      north: lastQueriedBounds.north + latPad,
      south: lastQueriedBounds.south - latPad,
      east: lastQueriedBounds.east + lngPad,
      west: lastQueriedBounds.west - lngPad,
    });
  }

  // Whenever the current view comes back empty, quietly peek at a much wider
  // area (same filters) just to name the nearest place that *does* have
  // matches — never touches the map/list the user is looking at unless they
  // tap "View <locality>".
  const [nearestAlternative, setNearestAlternative] = useState<NearestAlternative | null>(null);
  const altRequestIdRef = useRef(0);

  useEffect(() => {
    if (loading || error || spots.length > 0 || !lastQueriedBounds) {
      setNearestAlternative(null);
      return;
    }
    const requestId = ++altRequestIdRef.current;
    const originLat = userLocation?.lat ?? (lastQueriedBounds.north + lastQueriedBounds.south) / 2;
    const originLng = userLocation?.lng ?? (lastQueriedBounds.east + lastQueriedBounds.west) / 2;
    // A fixed, reasonably city-wide box (~±18km) — not proportional to the
    // current view, so this reliably finds a genuinely-nearby alternative
    // regardless of how zoomed in the empty search was.
    const PEEK_DEGREES = 0.16;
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

  function handleViewAlternative() {
    if (!nearestAlternative) return;
    setCenter([nearestAlternative.lat, nearestAlternative.lng]);
    setZoom(14);
    setFlyToken((t) => t + 1);
    refetch(boxAround(nearestAlternative.lat, nearestAlternative.lng));
  }

  const selectedSpot = spots.find((s) => s.id === selectedId) ?? null;

  return (
    <div className="flex h-[calc(100svh-4rem)] flex-col">
      <div className="space-y-3 border-b border-border bg-background px-4 py-3 sm:px-6">
        <ExploreSearchBar onLocationPicked={handleLocationPicked} />
        <div className="flex items-center justify-between gap-2">
          <ExploreFiltersBar
            filters={filters}
            onChange={updateFilters}
            onClearAll={clearAllFilters}
            activeCount={activeCount}
          />
          <div className="hidden shrink-0 sm:block">
            <SortSelect
              value={filters.sort}
              onChange={(sort) => updateFilters({ sort })}
              nearestDisabled={!userLocation}
            />
          </div>
        </div>
        <div className="sm:hidden">
          <SortSelect
            value={filters.sort}
            onChange={(sort) => updateFilters({ sort })}
            nearestDisabled={!userLocation}
          />
        </div>
        {activeCount > 0 ? <ActiveFilterChips filters={filters} onChange={updateFilters} /> : null}
        <AnimatePresence mode="wait">
          {!loading && !error ? (
            <motion.p
              key={spots.length}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={TRANSITION.fast}
              className="text-sm text-muted-foreground"
            >
              {spots.length} spot{spots.length === 1 ? "" : "s"} found
            </motion.p>
          ) : null}
        </AnimatePresence>
        {autoDroppedPrefs ? (
          <div className="flex items-center justify-between gap-3 rounded-lg bg-muted px-3 py-2 text-sm text-foreground">
            <span>Showing all spots. Your saved filters had no matches.</span>
            <button
              type="button"
              onClick={handleUndoAutoDrop}
              className="shrink-0 font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Undo
            </button>
          </div>
        ) : null}
      </div>

      <div className="relative flex-1 overflow-hidden lg:grid lg:grid-cols-[minmax(360px,420px)_1fr]">
        <div
          className={`overflow-y-auto p-4 sm:p-6 lg:block ${mobileView === "list" ? "block" : "hidden"}`}
        >
          <ExploreSpotList
            spots={spots}
            loading={loading}
            error={error}
            onRetry={() => lastQueriedBounds && refetch(lastQueriedBounds)}
            onClearFilters={clearAllFilters}
            onZoomOut={handleZoomOut}
            filters={filters}
            selectedId={selectedId}
            onSelect={setSelectedId}
            onHover={setHoveredId}
            userLocation={userLocation}
            sort={filters.sort}
            viewerVehicle={viewerVehicle}
            nearestAlternative={nearestAlternative}
            onViewAlternative={handleViewAlternative}
          />
        </div>

        <div className={`relative lg:block ${mobileView === "map" ? "block" : "hidden"}`}>
          <CoachPill
            id="explore-tap-pin"
            text="Tap a pin to preview a spot"
            active={isDesktop || mobileView === "map"}
            dismissOn={selectedId}
            className="absolute top-3 left-3 z-[1000]"
          />
          <ExploreMap
            spots={spots}
            selectedId={selectedId}
            hoveredId={hoveredId}
            onSelect={setSelectedId}
            onHover={setHoveredId}
            center={center}
            zoom={zoom}
            flyToken={flyToken}
            lastQueriedBounds={lastQueriedBounds}
            onSearchThisArea={refetch}
            onInitialBounds={handleInitialBounds}
            userLocation={userLocation}
          />

          {mobileView === "map" && selectedSpot ? (
            <div className="absolute inset-x-3 bottom-20 z-[1001] lg:hidden">
              <div className="relative rounded-xl bg-background shadow-lg ring-1 ring-foreground/10">
                <button
                  type="button"
                  onClick={() => setSelectedId(null)}
                  aria-label="Close spot preview"
                  className="absolute top-2 right-2 z-10 flex size-7 items-center justify-center rounded-full bg-background/90 shadow-sm"
                >
                  <X className="size-4" />
                </button>
                <ExploreSpotCard
                  spot={selectedSpot}
                  distanceKm={
                    userLocation
                      ? distanceKm(userLocation.lat, userLocation.lng, selectedSpot.lat, selectedSpot.lng)
                      : null
                  }
                  selected
                  onSelect={() => setSelectedId(selectedSpot.id)}
                  onHoverChange={() => undefined}
                  viewerVehicle={viewerVehicle}
                />
              </div>
            </div>
          ) : null}
        </div>
      </div>

      <CoachPill
        id="explore-map-list-switch"
        text="Switch between map and list"
        active={!isDesktop}
        dismissOn={mobileView}
        className="fixed bottom-32 left-1/2 z-[1000] -translate-x-1/2 lg:hidden"
      />
      <Button
        size="lg"
        onClick={() => setMobileView((v) => (v === "map" ? "list" : "map"))}
        className="fixed bottom-20 left-1/2 z-[1000] -translate-x-1/2 gap-1.5 rounded-full shadow-lg lg:hidden"
      >
        {mobileView === "map" ? (
          <>
            <ListIcon className="size-4" /> List
          </>
        ) : (
          <>
            <MapIcon className="size-4" /> Map
          </>
        )}
      </Button>
    </div>
  );
}
