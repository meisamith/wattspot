// Recently-picked locations for the nav search widget — a self-contained
// localStorage concern with no React dependency, kept separate from the
// component that renders it.
const RECENTS_KEY = "wattspot:recent-searches";
const MAX_RECENTS = 4;

export type RecentSearch = { label: string; lat: number; lng: number };

export function getRecents(): RecentSearch[] {
  try {
    const raw = localStorage.getItem(RECENTS_KEY);
    return raw ? (JSON.parse(raw) as RecentSearch[]) : [];
  } catch {
    return [];
  }
}

export function addRecent(entry: RecentSearch) {
  try {
    const next = [entry, ...getRecents().filter((r) => r.label !== entry.label)].slice(0, MAX_RECENTS);
    localStorage.setItem(RECENTS_KEY, JSON.stringify(next));
  } catch {
    // Storage disabled — recents just won't persist, which is harmless.
  }
}
