"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, Search, X } from "lucide-react";
import { searchPhoton, type PhotonSuggestion } from "@/lib/photon";
import { cn } from "@/lib/utils";

const DEBOUNCE_MS = 300;

export function HomeSearchBar({
  center,
  onLocationPicked,
}: {
  center: { lat: number; lng: number } | null;
  onLocationPicked: (lat: number, lng: number, label: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PhotonSuggestion[]>([]);
  const [searching, setSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [highlighted, setHighlighted] = useState(-1);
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
    onLocationPicked(result.lat, result.lon, result.label);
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

  return (
    <div className="relative">
      <div className="flex items-center gap-2.5 rounded-full bg-card px-4 py-3.5 shadow-[0_10px_30px_-6px_rgba(4,120,87,0.25)] ring-1 ring-black/5">
        <Search className="size-[18px] shrink-0 text-primary" aria-hidden="true" />
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => results.length > 0 && setShowResults(true)}
          onKeyDown={handleKeyDown}
          placeholder="Where are you parking?"
          aria-label="Where are you parking?"
          aria-expanded={showResults && results.length > 0}
          aria-autocomplete="list"
          aria-controls="home-search-suggestions"
          role="combobox"
          autoComplete="off"
          className="min-w-0 flex-1 bg-transparent text-[15px] text-foreground select-text placeholder:text-muted-foreground focus:outline-none"
        />
        {searching ? (
          <Loader2 className="size-4 shrink-0 animate-spin text-muted-foreground" aria-hidden="true" />
        ) : query ? (
          <button
            type="button"
            onClick={clearQuery}
            aria-label="Clear search"
            className="flex size-5 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="size-3.5" aria-hidden="true" />
          </button>
        ) : null}
      </div>
      {showResults && results.length > 0 ? (
        <ul
          id="home-search-suggestions"
          className="absolute z-30 mt-2 w-full overflow-hidden rounded-2xl border border-border bg-popover shadow-lg"
        >
          {results.map((result, i) => (
            <li key={result.id}>
              <button
                type="button"
                onClick={() => applyResult(result)}
                onMouseEnter={() => setHighlighted(i)}
                className={cn(
                  "block w-full select-text px-4 py-2.5 text-left text-sm focus-visible:outline-none",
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
  );
}
