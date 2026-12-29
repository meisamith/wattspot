"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { AnimatePresence, motion, useReducedMotion, type PanInfo } from "motion/react";
import { ChevronDown, MapPin, Navigation } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AsyncButton, type AsyncButtonStatus } from "@/components/shared/async-button";
import { RateExperienceDialog } from "@/features/reviews/rate-dialog";
import { SPRING, withReducedMotion } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { formatCountdownUntil } from "@/lib/datetime";
import { markArrivedAction, extendBookingAction } from "./actions";
import type { BookingWithSpot } from "./queries";

type Phase = "upcoming" | "arriving" | "active" | "ended";

const ARRIVING_WINDOW_MS = 30 * 60 * 1000;
const AMBER_WINDOW_MS = 15 * 60 * 1000;
const RING_LOOKAHEAD_MS = 60 * 60 * 1000;
const RING_R = 15;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_R;

function computePhase(booking: BookingWithSpot, now: number): Phase {
  if (booking.status === "completed") return "ended";
  const start = new Date(booking.start_at).getTime();
  const end = new Date(booking.end_at).getTime();
  if (now >= end) return "ended";
  if (now >= start) return "active";
  if (start - now <= ARRIVING_WINDOW_MS) return "arriving";
  return "upcoming";
}

function ringState(phase: Phase, booking: BookingWithSpot, now: number): { fraction: number; amber: boolean } {
  if (phase === "ended") return { fraction: 1, amber: false };
  const start = new Date(booking.start_at).getTime();
  const end = new Date(booking.end_at).getTime();
  if (phase === "active") {
    const total = Math.max(end - start, 1);
    const fraction = Math.min(1, Math.max(0, (now - start) / total));
    return { fraction, amber: end - now <= AMBER_WINDOW_MS };
  }
  const remaining = start - now;
  const fraction = Math.min(1, Math.max(0, 1 - remaining / RING_LOOKAHEAD_MS));
  return { fraction, amber: remaining <= AMBER_WINDOW_MS };
}

function statusLabel(phase: Phase, booking: BookingWithSpot, now: Date): string {
  if (phase === "ended") return "Rate your visit";
  if (phase === "active") {
    const label = formatCountdownUntil(booking.end_at, now);
    return label === "Starting now" ? "Wrapping up" : `${label} left`;
  }
  const label = formatCountdownUntil(booking.start_at, now);
  return label === "Starting now" ? "Starting now" : `Starts in ${label}`;
}

function ProgressRing({ fraction, amber }: { fraction: number; amber: boolean }) {
  const offset = RING_CIRCUMFERENCE * (1 - fraction);
  return (
    <svg viewBox="0 0 36 36" className="size-6 shrink-0 -rotate-90" aria-hidden="true">
      <circle cx="18" cy="18" r={RING_R} fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="3" />
      <circle
        cx="18"
        cy="18"
        r={RING_R}
        fill="none"
        stroke={amber ? "#F59E0B" : "#A3E635"}
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray={RING_CIRCUMFERENCE}
        strokeDashoffset={offset}
        style={{ transition: "stroke-dashoffset 0.6s linear, stroke 0.3s ease" }}
      />
    </svg>
  );
}

export function ActiveTripPill({
  booking,
  canExtend,
  className,
}: {
  booking: BookingWithSpot;
  canExtend: boolean;
  className?: string;
}) {
  const router = useRouter();
  const reduced = useReducedMotion();
  const [now, setNow] = useState(() => new Date());
  const [expanded, setExpanded] = useState(false);
  const [arriving, setArriving] = useState(false);
  const [extendStatus, setExtendStatus] = useState<AsyncButtonStatus>("idle");
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 15_000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!expanded) return;
    function handlePointerDown(e: PointerEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setExpanded(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setExpanded(false);
    }
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [expanded]);

  const phase = computePhase(booking, now.getTime());
  const { fraction, amber } = ringState(phase, booking, now.getTime());
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${booking.spots.lat},${booking.spots.lng}`;

  async function handleArrived() {
    setArriving(true);
    const result = await markArrivedAction(booking.id);
    setArriving(false);
    if (!result.ok) {
      toast.error("Couldn't update this", { description: result.error });
      return;
    }
    router.refresh();
  }

  async function handleExtend() {
    setExtendStatus("loading");
    const result = await extendBookingAction(booking.id);
    if (!result.ok) {
      setExtendStatus("idle");
      if (result.code === "slot_taken") {
        toast.info("That slot just got taken", { description: "Someone else booked it first." });
      } else {
        toast.error("Couldn't extend", { description: result.error });
      }
      return;
    }
    setExtendStatus("success");
    setTimeout(() => router.push(`/checkout/${result.data.newBookingId}`), 350);
  }

  function handleDragEnd(_event: PointerEvent | MouseEvent | TouchEvent, info: PanInfo) {
    if (info.offset.y < -40 || info.velocity.y < -500) setExpanded(false);
  }

  const actionButtonClass = "bg-white text-zinc-900 hover:bg-white/90";

  return (
    <motion.div
      ref={containerRef}
      layout
      transition={withReducedMotion(!!reduced, SPRING.snappy)}
      drag={expanded && !reduced ? "y" : false}
      dragConstraints={{ top: 0, bottom: 0 }}
      dragElastic={{ top: 0.3, bottom: 0 }}
      onDragEnd={handleDragEnd}
      className={cn(
        "select-none overflow-hidden bg-zinc-900 text-white shadow-lg shadow-black/30 ring-1 ring-white/10",
        expanded ? "w-[min(320px,calc(100vw-2rem))] rounded-2xl p-4" : "rounded-full px-3 py-2",
        className,
      )}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        {!expanded ? (
          <motion.button
            key="collapsed"
            type="button"
            onClick={() => setExpanded(true)}
            initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.12 }}
            className="flex items-center gap-2 focus-visible:outline-none"
            aria-label={`${booking.spots.title} — ${statusLabel(phase, booking, now)}. Tap for details.`}
          >
            <ProgressRing fraction={fraction} amber={amber} />
            <span className="max-w-[160px] truncate text-sm font-medium">
              {statusLabel(phase, booking, now)}
            </span>
          </motion.button>
        ) : (
          <motion.div
            key="expanded"
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
          >
            <div className="mx-auto mb-2 h-1 w-8 shrink-0 rounded-full bg-white/20" aria-hidden="true" />
            <div className="flex items-start gap-3">
              <ProgressRing fraction={fraction} amber={amber} />
              <div className="min-w-0 flex-1">
                <h3 className="truncate text-sm font-semibold">{booking.spots.title}</h3>
                <p className="flex items-center gap-1 truncate text-xs text-white/60">
                  <MapPin className="size-3 shrink-0" aria-hidden="true" />
                  {[booking.spots.locality, booking.spots.city].filter(Boolean).join(", ")}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setExpanded(false)}
                aria-label="Collapse"
                className="shrink-0 rounded-full p-1 text-white/50 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
              >
                <ChevronDown className="size-4" aria-hidden="true" />
              </button>
            </div>

            <p className="mt-2.5 text-sm font-medium text-white/90">{statusLabel(phase, booking, now)}</p>

            <div className="mt-3 flex flex-wrap gap-2">
              {phase === "upcoming" || phase === "arriving" ? (
                <>
                  <Button asChild size="sm" variant="secondary" className="bg-white/10 text-white hover:bg-white/20">
                    <a href={directionsUrl} target="_blank" rel="noreferrer">
                      <Navigation className="size-3.5" />
                      Directions
                    </a>
                  </Button>
                  {phase === "upcoming" ? (
                    <Button asChild size="sm" variant="ghost" className="text-white hover:bg-white/10">
                      <Link href={`/bookings/${booking.id}`}>View booking</Link>
                    </Button>
                  ) : (
                    <AsyncButton
                      status={arriving ? "loading" : "idle"}
                      onClick={handleArrived}
                      idleLabel="I've arrived"
                      loadingLabel="Updating…"
                      size="sm"
                      className={actionButtonClass}
                    />
                  )}
                </>
              ) : phase === "active" ? (
                canExtend ? (
                  <AsyncButton
                    status={extendStatus}
                    onErrorSettled={() => setExtendStatus("idle")}
                    onClick={handleExtend}
                    idleLabel="Extend 30 min"
                    loadingLabel="Extending…"
                    successLabel="Reserved"
                    size="sm"
                    className={actionButtonClass}
                  />
                ) : null
              ) : (
                <RateExperienceDialog
                  bookingId={booking.id}
                  spotTitle={booking.spots.title}
                  trigger={
                    <Button size="sm" className={actionButtonClass}>
                      Rate your visit
                    </Button>
                  }
                />
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
