"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Search, X, LocateFixed, Loader2, History, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MagneticButton } from "@/components/shared/magnetic-button";
import { searchAddress, type NominatimResult } from "@/lib/geocode";
import { SPRING, TRANSITION } from "@/lib/motion";
import { cn } from "@/lib/utils";

const RECENTS_KEY = "wattspot:recent-searches";
const MAX_RECENTS = 4;

const POPULAR_LOCALITIES = [
  "Jayalakshmipuram, Mysuru",
  "Vijayanagar, Mysuru",
  "Indiranagar, Bengaluru",
  "Koramangala, Bengaluru",
  "Jayanagar, Bengaluru",
];

type RecentSearch = { label: string; lat: number; lng: number };

function getRecents(): RecentSearch[] {
  try {
    const raw = localStorage.getItem(RECENTS_KEY);
    return raw ? (JSON.parse(raw) as RecentSearch[]) : [];
  } catch {
    return [];
  }
}

function addRecent(entry: RecentSearch) {
  try {
    const next = [entry, ...getRecents().filter((r) => r.label !== entry.label)].slice(0, MAX_RECENTS);
    localStorage.setItem(RECENTS_KEY, JSON.stringify(next));
  } catch {
    // Storage disabled — recents just won't persist, which is harmless.
  }
}

const DESKTOP_QUERY = "(min-width: 768px)";

export function NavSearchExpand({ navLinks }: { navLinks: { href: string; label: string }[] }) {
  const reduced = useReducedMotion();
  const router = useRouter();
  const pathname = usePathname();

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<NominatimResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);
  const [recents, setRecents] = useState<RecentSearch[]>([]);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const skipNextSearchRef = useRef(false);

  useEffect(() => {
    if (open) {
      setRecents(getRecents());
      const t = setTimeout(() => inputRef.current?.focus(), 50);
      return () => clearTimeout(t);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") close();
    }
    function handleClick(e: MouseEvent) {
      // Mobile renders a full-screen overlay with its own close button —
      // only the desktop inline panel needs an outside-click dismiss.
      if (!window.matchMedia(DESKTOP_QUERY).matches) return;
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) close();
    }
    document.addEventListener("keydown", handleKey);
    document.addEventListener("mousedown", handleClick);
    return () => {
      document.removeEventListener("keydown", handleKey);
      document.removeEventListener("mousedown", handleClick);
    };
  }, [open]);

  useEffect(() => {
    if (skipNextSearchRef.current) {
      skipNextSearchRef.current = false;
      return;
    }
    if (query.trim().length < 3) {
      setResults([]);
      return;
    }
    const timer = setTimeout(() => void runSearch(query), 400);
    return () => clearTimeout(timer);
  }, [query]);

  async function runSearch(q: string): Promise<NominatimResult[]> {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setSearching(true);
    try {
      const found = await searchAddress(q, controller.signal);
      setResults(found);
      return found;
    } catch {
      return [];
    } finally {
      if (!controller.signal.aborted) setSearching(false);
    }
  }

  function close() {
    setOpen(false);
    setQuery("");
    setResults([]);
  }

  function pick(result: NominatimResult) {
    const lat = Number(result.lat);
    const lng = Number(result.lon);
    addRecent({ label: result.display_name, lat, lng });
    close();
    router.push(`/explore?lat=${lat}&lng=${lng}`);
  }

  async function pickLocality(label: string) {
    skipNextSearchRef.current = true;
    setQuery(label);
    const found = await runSearch(label);
    if (found[0]) pick(found[0]);
  }

  function useMyLocation() {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false);
        close();
        router.push(`/explore?lat=${position.coords.latitude}&lng=${position.coords.longitude}`);
      },
      () => setLocating(false),
      { enableHighAccuracy: true, timeout: 8000 },
    );
  }

  function pickRecent(recent: RecentSearch) {
    addRecent(recent);
    close();
    router.push(`/explore?lat=${recent.lat}&lng=${recent.lng}`);
  }

  const searchInput = (
    <Input
      ref={inputRef}
      value={query}
      onChange={(e) => setQuery(e.target.value)}
      placeholder="Search a locality — Indiranagar, Jayanagar…"
      aria-label="Search a locality"
      autoComplete="off"
      className="h-10"
    />
  );

  const suggestionsList = (
    <div className="space-y-3">
      <button
        type="button"
        onClick={useMyLocation}
        disabled={locating}
        className="flex min-h-9 w-full items-center gap-2 rounded-md px-1 text-left text-sm font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
      >
        {locating ? <Loader2 className="size-3.5 animate-spin" /> : <LocateFixed className="size-3.5" />}
        {locating ? "Finding you…" : "Use my location"}
      </button>

      {searching ? (
        <p className="px-1 text-sm text-muted-foreground">Searching…</p>
      ) : results.length > 0 ? (
        <ul className="space-y-0.5">
          {results.map((result, i) => (
            <li key={`${result.lat}-${result.lon}-${i}`}>
              <button
                type="button"
                onClick={() => pick(result)}
                className="flex w-full items-center gap-2 rounded-md px-1 py-2 text-left text-sm hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
              >
                <MapPin className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                <span className="line-clamp-1">{result.display_name}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : query.trim().length === 0 ? (
        <>
          {recents.length > 0 ? (
            <div>
              <p className="px-1 pb-1 text-xs font-medium text-muted-foreground">Recent</p>
              <ul className="space-y-0.5">
                {recents.map((r) => (
                  <li key={r.label}>
                    <button
                      type="button"
                      onClick={() => pickRecent(r)}
                      className="flex w-full items-center gap-2 rounded-md px-1 py-2 text-left text-sm hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
                    >
                      <History className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                      <span className="line-clamp-1">{r.label}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <div>
            <p className="px-1 pb-1 text-xs font-medium text-muted-foreground">Popular localities</p>
            <ul className="space-y-0.5">
              {POPULAR_LOCALITIES.map((label) => (
                <li key={label}>
                  <button
                    type="button"
                    onClick={() => pickLocality(label)}
                    className="flex w-full items-center gap-2 rounded-md px-1 py-2 text-left text-sm hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
                  >
                    <MapPin className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                    {label}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </>
      ) : null}
    </div>
  );

  return (
    <>
      {/* Mobile: icon that opens a full-width overlay. Both trees render
          unconditionally (CSS-gated via md:) rather than branching on a
          JS media-query, so there's no hydration flash of the wrong layout. */}
      <div className="md:hidden">
        <Button variant="ghost" size="icon" aria-label="Search for a place" onClick={() => setOpen(true)}>
          <Search className="size-4" />
        </Button>
        <AnimatePresence>
          {open ? (
            <motion.div
              role="dialog"
              aria-label="Search for a place"
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, y: -8 }}
              transition={TRANSITION.fast}
              className="fixed inset-0 z-[60] flex flex-col bg-background"
            >
              <div className="flex items-center gap-2 border-b border-border p-3">
                <div className="flex-1">{searchInput}</div>
                <Button variant="ghost" size="icon" aria-label="Close search" onClick={close}>
                  <X className="size-4" />
                </Button>
              </div>
              <div className="flex-1 overflow-y-auto p-4">{suggestionsList}</div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

      {/* Desktop: nav links fade out, search icon expands into an input. */}
      <div ref={containerRef} className="hidden items-center gap-1 md:flex">
        <AnimatePresence initial={false}>
          {!open ? (
            <motion.div
              key="links"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={TRANSITION.fast}
              className="flex items-center gap-1"
            >
              {navLinks.map((link) => {
                const isActive = pathname === link.href || pathname.startsWith(`${link.href}/`);
                const linkEl = (
                  <Link
                    key={link.href}
                    href={link.href}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "rounded-md px-3 py-2 text-sm font-medium transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                      isActive ? "bg-muted text-foreground" : "text-muted-foreground",
                    )}
                  >
                    {link.label}
                  </Link>
                );
                return link.href === "/host/new" ? (
                  <MagneticButton key={link.href} className="inline-block">
                    {linkEl}
                  </MagneticButton>
                ) : (
                  linkEl
                );
              })}
            </motion.div>
          ) : null}
        </AnimatePresence>

        <div className="relative flex items-center">
          <AnimatePresence>
            {open ? (
              <motion.div
                key="panel"
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: 288, opacity: 1 }}
                exit={{ width: 0, opacity: 0 }}
                transition={SPRING.gentle}
                className="overflow-hidden"
              >
                <div className="w-72 pr-2">{searchInput}</div>
              </motion.div>
            ) : null}
          </AnimatePresence>
          <Button
            variant="ghost"
            size="icon"
            aria-label={open ? "Close search" : "Search for a place"}
            aria-expanded={open}
            onClick={() => (open ? close() : setOpen(true))}
          >
            {open ? <X className="size-4" /> : <Search className="size-4" />}
          </Button>

          <AnimatePresence>
            {open ? (
              <motion.div
                initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
                transition={TRANSITION.fast}
                className="absolute top-full right-0 z-50 mt-2 w-80 origin-top-right rounded-xl border border-border bg-popover p-3 text-left shadow-lg ring-1 ring-foreground/10"
              >
                {suggestionsList}
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      </div>
    </>
  );
}
