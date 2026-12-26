"use client";

import { useEffect, useRef, useState } from "react";
import { LocateFixed, Loader2, Search } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { searchAddress, type NominatimResult } from "@/lib/geocode";

export function ExploreSearchBar({
  onLocationPicked,
}: {
  onLocationPicked: (lat: number, lng: number, label: string, isMyLocation: boolean) => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<NominatimResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [locating, setLocating] = useState(false);
  const skipNextSearchRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (skipNextSearchRef.current) {
      skipNextSearchRef.current = false;
      return;
    }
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
        setShowResults(true);
      } catch {
        // A cancelled/failed search just means no suggestions.
      } finally {
        if (!controller.signal.aborted) setSearching(false);
      }
    }, 450);
    return () => clearTimeout(timer);
  }, [query]);

  function applyResult(result: NominatimResult) {
    skipNextSearchRef.current = true;
    setQuery(result.display_name);
    setShowResults(false);
    setResults([]);
    onLocationPicked(Number(result.lat), Number(result.lon), result.display_name, false);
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
        onLocationPicked(position.coords.latitude, position.coords.longitude, "Your location", true);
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

  return (
    <div className="flex gap-2">
      <div className="relative flex-1">
        <Search
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          className="h-11 pl-9"
          placeholder="Search a place or area in India…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => results.length > 0 && setShowResults(true)}
          aria-label="Search a place or area"
          autoComplete="off"
        />
        {searching ? (
          <Loader2
            className="absolute top-1/2 right-3 size-4 -translate-y-1/2 animate-spin text-muted-foreground"
            aria-hidden="true"
          />
        ) : null}
        {showResults && results.length > 0 ? (
          <ul className="absolute z-20 mt-1 w-full overflow-hidden rounded-lg border border-border bg-popover shadow-md">
            {results.map((result, i) => (
              <li key={`${result.lat}-${result.lon}-${i}`}>
                <button
                  type="button"
                  className="block w-full px-3 py-2.5 text-left text-sm hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
                  onClick={() => applyResult(result)}
                >
                  {result.display_name}
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      <Button
        type="button"
        variant="outline"
        onClick={handleUseMyLocation}
        disabled={locating}
        className="h-11 shrink-0"
        aria-label="Use my current location"
      >
        {locating ? <Loader2 className="animate-spin" /> : <LocateFixed />}
        <span className="hidden sm:inline">{locating ? "Finding you…" : "Near me"}</span>
      </Button>
    </div>
  );
}
