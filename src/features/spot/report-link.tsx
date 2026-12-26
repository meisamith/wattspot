"use client";

import { toast } from "sonner";

export function ReportListingLink() {
  return (
    <button
      type="button"
      onClick={() =>
        toast.info("Thanks for looking out", {
          description: "Reporting listings isn't wired up yet — it's coming soon.",
        })
      }
      className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:rounded-sm"
    >
      Report this listing
    </button>
  );
}
