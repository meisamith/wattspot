"use client";

// Only triggers if the ROOT LAYOUT itself throws (rare) — must render its
// own <html>/<body> since it replaces the layout entirely, unlike error.tsx.
export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="flex min-h-svh flex-col items-center justify-center gap-4 bg-[#fafafa] px-6 text-center font-sans text-[#18181b]">
        <h1 className="text-2xl font-semibold">This page hit a snag</h1>
        <p className="max-w-sm text-[#52525b]">
          WattSpot ran into a problem loading this page. Try again?
        </p>
        <button
          onClick={reset}
          className="h-11 rounded-lg bg-[#047857] px-5 text-sm font-medium text-white"
        >
          Try again
        </button>
      </body>
    </html>
  );
}
