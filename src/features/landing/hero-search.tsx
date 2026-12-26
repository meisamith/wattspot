"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ChevronDown, LocateFixed, Loader2, Search, Zap, Car, Clock3 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { MagneticButton } from "@/components/shared/magnetic-button";
import HeroMap from "@/features/landing/hero-map-loader";
import type { HeroMapSpot } from "@/features/landing/hero-map";
import { searchAddress, type NominatimResult } from "@/lib/geocode";
import { fetchSpotsInBounds } from "@/features/explore/queries";
import { DEFAULT_FILTERS } from "@/features/explore/types";
import type { SpotType } from "@/types/database";

const MYSURU_CENTER: [number, number] = [12.2958, 76.6394];
const CITY_BOX_DEGREES = 0.12;
const LOCALITY_BOX_DEGREES = 0.025;

type Intent = "charge" | "park";
type Timing = "now" | "later" | "pick";

const INTENT_OPTIONS: { value: Intent; label: string; icon: typeof Zap; types: SpotType[] }[] = [
  { value: "charge", label: "charge my EV", icon: Zap, types: ["charger", "both"] },
  { value: "park", label: "park", icon: Car, types: ["parking", "both"] },
];

const TIMING_OPTIONS: { value: Timing; label: string; description: string }[] = [
  { value: "now", label: "right now", description: "Only show spots free this minute." },
  { value: "later", label: "later today", description: "See everything, pick a time on the spot page." },
  { value: "pick", label: "at a specific time", description: "Browse spots, then choose your slot when booking." },
];

function SentenceChip({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex h-10 items-center gap-1 rounded-full border border-primary/30 bg-primary/5 px-3 font-semibold text-primary hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {children}
      <ChevronDown className="size-3.5" aria-hidden="true" />
    </button>
  );
}

export function HeroSearch() {
  const router = useRouter();
  const [intent, setIntent] = useState<Intent>("charge");
  const [timing, setTiming] = useState<Timing>("now");
  const [locationLabel, setLocationLabel] = useState("Mysuru");
  const [picked, setPicked] = useState<{ lat: number; lng: number } | null>(null);

  const [intentSheetOpen, setIntentSheetOpen] = useState(false);
  const [locationSheetOpen, setLocationSheetOpen] = useState(false);
  const [timingSheetOpen, setTimingSheetOpen] = useState(false);

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<NominatimResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const [liveSpots, setLiveSpots] = useState<HeroMapSpot[]>([]);
  const [liveLoading, setLiveLoading] = useState(true);
  const liveRequestId = useRef(0);

  const center: [number, number] = picked ? [picked.lat, picked.lng] : MYSURU_CENTER;
  const boxDegrees = picked ? LOCALITY_BOX_DEGREES : CITY_BOX_DEGREES;

  useEffect(() => {
    const requestId = ++liveRequestId.current;
    setLiveLoading(true);
    const bounds = {
      north: center[0] + boxDegrees,
      south: center[0] - boxDegrees,
      east: center[1] + boxDegrees,
      west: center[1] - boxDegrees,
    };
    const types = INTENT_OPTIONS.find((o) => o.value === intent)!.types;

    fetchSpotsInBounds(bounds, { ...DEFAULT_FILTERS, types, availableNow: timing === "now" })
      .then((spots) => {
        if (requestId !== liveRequestId.current) return;
        setLiveSpots(spots.slice(0, 12));
      })
      .catch(() => {
        if (requestId === liveRequestId.current) setLiveSpots([]);
      })
      .finally(() => {
        if (requestId === liveRequestId.current) setLiveLoading(false);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [center[0], center[1], boxDegrees, intent, timing]);

  useEffect(() => {
    if (query.trim().length < 3) {
      setResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setSearching(true);
      try {
        const found = await searchAddress(query, controller.signal);
        setResults(found);
      } catch {
        // A cancelled/failed search just means no suggestions.
      } finally {
        if (!controller.signal.aborted) setSearching(false);
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [query]);

  function applyResult(result: NominatimResult) {
    setPicked({ lat: Number(result.lat), lng: Number(result.lon) });
    setLocationLabel(result.display_name.split(",").slice(0, 2).join(","));
    setQuery("");
    setResults([]);
    setLocationSheetOpen(false);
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
        setPicked({ lat: position.coords.latitude, lng: position.coords.longitude });
        setLocationLabel("your location");
        setLocationSheetOpen(false);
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

  function handleSearch() {
    const params = new URLSearchParams();
    if (picked) {
      params.set("lat", String(picked.lat));
      params.set("lng", String(picked.lng));
    }
    const types = INTENT_OPTIONS.find((o) => o.value === intent)!.types;
    params.set("type", types.join(","));
    if (timing === "now") params.set("now", "1");
    router.push(`/explore?${params.toString()}`);
  }

  const activeIntent = INTENT_OPTIONS.find((o) => o.value === intent)!;
  const activeTiming = TIMING_OPTIONS.find((o) => o.value === timing)!;
  const liveLine =
    liveSpots.length === 0 && !liveLoading
      ? timing === "now"
        ? `Nothing free near ${locationLabel} right now — browse anyway`
        : `No spots near ${locationLabel} yet — try a bigger area`
      : timing === "now"
        ? `${liveSpots.length}${liveSpots.length >= 12 ? "+" : ""} spot${liveSpots.length === 1 ? "" : "s"} free near ${locationLabel} right now`
        : `${liveSpots.length}${liveSpots.length >= 12 ? "+" : ""} spot${liveSpots.length === 1 ? "" : "s"} near ${locationLabel}`;

  return (
    <div className="w-full max-w-xl space-y-3">
      <div className="rounded-2xl border border-border bg-card p-4 text-left shadow-sm sm:p-5">
        <p className="text-lg leading-relaxed font-medium text-balance text-foreground sm:text-xl">
          I need to{" "}
          <SentenceChip onClick={() => setIntentSheetOpen(true)}>{activeIntent.label}</SentenceChip> near{" "}
          <SentenceChip onClick={() => setLocationSheetOpen(true)}>{locationLabel}</SentenceChip>{" "}
          <SentenceChip onClick={() => setTimingSheetOpen(true)}>{activeTiming.label}</SentenceChip>.
        </p>

        <p className="mt-3 min-h-5 text-sm text-muted-foreground" aria-live="polite">
          {liveLoading ? "Checking what's nearby…" : liveLine}
        </p>

        <MagneticButton className="mt-4">
          <Button size="lg" className="w-full" onClick={handleSearch}>
            <Search className="size-4" />
            Search spots
          </Button>
        </MagneticButton>
      </div>

      <HeroMap spots={liveSpots} center={center} />

      {/* Intent sheet */}
      <Sheet open={intentSheetOpen} onOpenChange={setIntentSheetOpen}>
        <SheetContent side="bottom">
          <SheetHeader>
            <SheetTitle>What do you need?</SheetTitle>
            <SheetDescription>This picks which spots we show you.</SheetDescription>
          </SheetHeader>
          <div className="space-y-2 p-4 pt-0">
            {INTENT_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => {
                  setIntent(option.value);
                  setIntentSheetOpen(false);
                }}
                className="flex w-full items-center gap-3 rounded-xl border border-border p-3 text-left hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <option.icon className="size-4" aria-hidden="true" />
                </span>
                <span className="text-sm font-medium text-foreground capitalize">{option.label}</span>
              </button>
            ))}
          </div>
        </SheetContent>
      </Sheet>

      {/* Location sheet */}
      <Sheet open={locationSheetOpen} onOpenChange={setLocationSheetOpen}>
        <SheetContent side="bottom">
          <SheetHeader>
            <SheetTitle>Where near you?</SheetTitle>
            <SheetDescription>Search a locality or use your current location.</SheetDescription>
          </SheetHeader>
          <div className="space-y-3 p-4 pt-0">
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                autoFocus
                className="h-11 pl-9"
                placeholder="Search a locality — Gokulam, Jayanagar…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Search a locality"
                autoComplete="off"
              />
              {searching ? (
                <Loader2
                  className="absolute top-1/2 right-3 size-4 -translate-y-1/2 animate-spin text-muted-foreground"
                  aria-hidden="true"
                />
              ) : null}
            </div>

            <button
              type="button"
              onClick={handleUseMyLocation}
              disabled={locating}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-md px-1 text-sm font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
            >
              {locating ? <Loader2 className="size-3.5 animate-spin" /> : <LocateFixed className="size-3.5" />}
              {locating ? "Finding you…" : "Use my location"}
            </button>

            {results.length > 0 ? (
              <ul className="max-h-64 space-y-1 overflow-y-auto">
                {results.map((result, i) => (
                  <li key={`${result.lat}-${result.lon}-${i}`}>
                    <button
                      type="button"
                      className="block w-full rounded-lg px-3 py-2.5 text-left text-sm hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
                      onClick={() => applyResult(result)}
                    >
                      {result.display_name}
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </SheetContent>
      </Sheet>

      {/* Timing sheet */}
      <Sheet open={timingSheetOpen} onOpenChange={setTimingSheetOpen}>
        <SheetContent side="bottom">
          <SheetHeader>
            <SheetTitle>When?</SheetTitle>
            <SheetDescription>You can always change your exact time on the spot page.</SheetDescription>
          </SheetHeader>
          <div className="space-y-2 p-4 pt-0">
            {TIMING_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => {
                  setTiming(option.value);
                  setTimingSheetOpen(false);
                }}
                className="flex w-full items-start gap-3 rounded-xl border border-border p-3 text-left hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Clock3 className="size-4" aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-sm font-medium text-foreground capitalize">{option.label}</span>
                  <span className="block text-xs text-muted-foreground">{option.description}</span>
                </span>
              </button>
            ))}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
