import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { cn } from "@/lib/utils";

/** A top-of-page "back" affordance for deep pages (spot, checkout, booking
 * detail, host wizard) — a fixed destination rather than router.back(), so
 * it works the same whether the page was reached via in-app navigation or a
 * shared link. */
export function BackLink({
  href,
  label,
  className,
}: {
  href: string;
  label: string;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex min-h-9 items-center gap-1 rounded-md py-1 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className,
      )}
    >
      <ChevronLeft className="size-4 shrink-0" aria-hidden="true" />
      {label}
    </Link>
  );
}
