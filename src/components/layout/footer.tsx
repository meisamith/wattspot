"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AtSign, Globe, MessageCircle } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Container } from "@/components/shared/container";
import { cn } from "@/lib/utils";

const SOCIALS = [
  { icon: AtSign, label: "Instagram" },
  { icon: MessageCircle, label: "Twitter" },
  { icon: Globe, label: "LinkedIn" },
];

const columns = [
  {
    heading: "Drivers",
    links: [
      { href: "/explore", label: "Find a spot" },
      { href: "/how-it-works", label: "How it works" },
    ],
  },
  {
    heading: "Hosts",
    links: [
      { href: "/host/new", label: "List your spot" },
      { href: "/host/earnings", label: "Host earnings" },
    ],
  },
  {
    heading: "Company",
    links: [
      { href: "/about", label: "About WattSpot" },
      { href: "/contact", label: "Contact us" },
    ],
  },
];

export function Footer() {
  const pathname = usePathname();
  // The home page is one fixed, non-scrolling screen on mobile (the map
  // fills it) — the footer would never be reachable there anyway, so it's
  // desktop-only on that one route instead of adding dead space below the map.
  const isHome = pathname === "/";

  return (
    <footer className={cn("border-t border-border bg-muted/40", isHome && "hidden lg:block")}>
      <Container className="flex flex-col gap-8 py-10 sm:py-12">
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
          <div className="col-span-2 space-y-3 sm:col-span-1">
            <Logo />
            <p className="max-w-[20ch] text-sm text-muted-foreground">
              EV chargers and parking, shared by neighbours across Mysuru and
              Bengaluru.
            </p>
            <div className="flex gap-2">
              {SOCIALS.map(({ icon: Icon, label }) => (
                <span
                  key={label}
                  title={`${label} (coming soon)`}
                  className="flex size-8 items-center justify-center rounded-full bg-muted text-muted-foreground"
                >
                  <Icon className="size-3.5" aria-hidden="true" />
                </span>
              ))}
            </div>
          </div>
          {columns.map((col) => (
            <div key={col.heading} className="space-y-3">
              <p className="text-sm font-semibold text-foreground">{col.heading}</p>
              <ul className="space-y-2">
                {col.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:rounded-sm"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="flex flex-col gap-2 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; {new Date().getFullYear()} WattSpot. Made in Mysuru &amp; Bengaluru.</p>
          <div className="flex gap-4">
            <Link href="/terms" className="hover:text-foreground">
              Terms
            </Link>
            <Link href="/privacy" className="hover:text-foreground">
              Privacy
            </Link>
            <Link href="/refund-policy" className="hover:text-foreground">
              Refund policy
            </Link>
          </div>
        </div>
      </Container>
    </footer>
  );
}
