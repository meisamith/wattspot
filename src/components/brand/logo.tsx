import Link from "next/link";
import { Zap } from "lucide-react";
import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      aria-label="WattSpot home"
      className={cn(
        "flex items-center gap-2 rounded-md font-semibold text-foreground transition-opacity hover:opacity-80",
        className,
      )}
    >
      <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-accent-bright">
        <Zap className="size-4 fill-current" aria-hidden="true" />
      </span>
      <span className="text-lg tracking-tight">WattSpot</span>
    </Link>
  );
}
