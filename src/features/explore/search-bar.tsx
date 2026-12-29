"use client";

import { useEffect, useRef, useState } from "react";
import { LocateFixed, Loader2, Search, X } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { searchPhoton, type PhotonSuggestion } from "@/lib/photon";
import { cn } from "@/lib/utils";

const DEBOUNCE_MS = 300;

export function ExploreSearchBar({
  center,
  onLocationPicked,
}: {
  center: { lat: number; lng: number } | null;
  onLocationPicked: (lat: number, lng: number, label: string, isMyLocation: boolean) => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PhotonSuggestion[]>([]);
  const [searching, setSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [highlighted, setHighlighted] = useState(-1);
  const [locating, setLocating] = useState(false);
  const skipNextSearchRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const centerRef = useRef(center);
  centerRef.current = center;

  useEffect(() => {
    if (skipNextSearchRef.current) {
      skipNextSearchRef.current = false;
      return;
    }
    if (query.trim().length < 3) {
      setResults([]);
      setHighlighted(-1);
      return;
    }
    const timer = setTimeout(async () => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setSearching(true);
      try {
        const found = await searchPhoton(query, centerRef.current, controller.signal);
        setResults(found);
        setHighlighted(-1);
        setShowResults(true);
      } catch {
        // A cancelled/failed search just means no suggestions.
      } finally {
        if (!controller.signal.aborted) setSearching(false);
      }
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [query]);

  function applyResult(result: PhotonSuggestion) {
    skipNextSearchRef.current = true;
    setQuery(result.label);
    setShowResults(false);
    setResults([]);
    setHighlighted(-1);
    onLocationPicked(result.lat, result.lon, result.label, false);
  }

  function clearQuery() {
    skipNextSearchRef.current = true;
    setQuery("");
    setResults([]);
    setShowResults(false);
    setHighlighted(-1);
    inputRef.current?.focus();
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      if (results.length === 0) return;
      e.preventDefault();
      setShowResults(true);
      setHighlighted((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      if (results.length === 0) return;
      e.preventDefault();
      setHighlighted((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      const pick = results[highlighted] ?? results[0];
      if (pick && showResults) {
        e.preventDefault();
        applyResult(pick);
      }
    } else if (e.key === "Escape") {
      if (showResults) {
        e.preventDefault();
        setShowResults(false);
      } else if (query) {
        clearQuery();
      }
    }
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
          ref={inputRef}
          className="h-11 pr-9 pl-9 select-text"
          placeholder="Search a place or area in India…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => results.length > 0 && setShowResults(true)}
          onKeyDown={handleKeyDown}
          aria-label="Search a place or area"
          aria-expanded={showResults && results.length > 0}
          aria-autocomplete="list"
          aria-controls="explore-search-suggestions"
          role="combobox"
          autoComplete="off"
        />
        {searching ? (
          <Loader2
            className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 animate-spin text-muted-foreground"
            aria-hidden="true"
          />
        ) : query ? (
          <button
            type="button"
            onClick={clearQuery}
            aria-label="Clear search"
            className="absolute top-1/2 right-2.5 flex size-5 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="size-3.5" aria-hidden="true" />
          </button>
        ) : null}
        {showResults && results.length > 0 ? (
          <ul
            id="explore-search-suggestions"
            className="absolute z-20 mt-1 w-full overflow-hidden rounded-lg border border-border bg-popover shadow-md"
          >
            {results.map((result, i) => (
              <li key={result.id}>
                <button
                  type="button"
                  onClick={() => applyResult(result)}
                  onMouseEnter={() => setHighlighted(i)}
                  className={cn(
                    "block w-full select-text px-3 py-2.5 text-left text-sm focus-visible:outline-none",
                    i === highlighted ? "bg-muted" : "hover:bg-muted",
                  )}
                >
                  {result.label}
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
