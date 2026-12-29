"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Bike, Car, ShieldCheck } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { WheelPicker, type WheelOption } from "@/components/shared/wheel-picker";
import { ChipToggle } from "@/components/shared/chip-toggle";
import { CoachPill } from "@/components/shared/coach-pill";
import { AsyncButton, type AsyncButtonStatus } from "@/components/shared/async-button";
import { VEHICLE_OPTIONS } from "@/lib/spot-options";
import { estimateChargeAddedKm, type VehicleProfile } from "@/lib/vehicles";
import { formatTime12h, formatDuration } from "@/lib/time-format";
import { computeBookingPrice, formatRupees } from "@/lib/money";
import { createBookingAction } from "./actions";
import {
  buildNext30Days,
  windowsForDay,
  generateStartTimeOptions,
  generateEndTimeOptions,
  timeToMinutes,
  overlapsAny,
  bookingToDayRange,
  nowMinutesIfToday,
  weekdayNameFor,
  MIN_BOOKING_HOURS,
  MAX_BOOKING_HOURS,
  FREE_CANCELLATION_WINDOW_HOURS,
  type BookedRange,
} from "./availability";
import { PriceBreakdown } from "./price-breakdown";
import type { AvailabilityRow, ConnectorType, SpotRow, VehicleType } from "@/types/database";

export function BookingWidget({
  spot,
  availability,
  bookedRanges,
  currentUserId,
  viewerVehicle,
}: {
  spot: SpotRow;
  availability: AvailabilityRow[];
  bookedRanges: { start_at: string; end_at: string }[];
  currentUserId: string | null;
  /** The driver's saved vehicle, when it's a known EV we have specs for. */
  viewerVehicle: VehicleProfile | null;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const isHost = currentUserId === spot.host_id;
  const needsConnector = spot.spot_type === "charger" || spot.spot_type === "both";
  const knowsVehicle = !!viewerVehicle && spot.vehicle_types.includes(viewerVehicle.category);

  const [dateKey, setDateKey] = useState<string | null>(null);
  const [arriveTime, setArriveTime] = useState<string | null>(null);
  const [leaveTime, setLeaveTime] = useState<string | null>(null);
  const [vehicleType, setVehicleType] = useState<VehicleType | null>(
    knowsVehicle && viewerVehicle ? viewerVehicle.category : spot.vehicle_types.length === 1 ? spot.vehicle_types[0] : null,
  );
  const [reserveStatus, setReserveStatus] = useState<AsyncButtonStatus>("idle");

  // Never ask the driver to pick a connector — use their saved vehicle's
  // plug when it's supported here, otherwise the spot's only/first option.
  const connectorType: ConnectorType | null = needsConnector
    ? viewerVehicle?.connector && spot.connector_types.includes(viewerVehicle.connector)
      ? viewerVehicle.connector
      : (spot.connector_types[0] ?? null)
    : null;

  // Restore a selection carried over through the /login?next= round-trip.
  useEffect(() => {
    const d = searchParams.get("date");
    const s = searchParams.get("start");
    const e = searchParams.get("end");
    const v = searchParams.get("vehicle");
    if (d) setDateKey(d);
    if (s) setArriveTime(s);
    if (e) setLeaveTime(e);
    if (v) setVehicleType(v as VehicleType);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const days = useMemo(() => buildNext30Days(availability), [availability]);
  const selectedDay = days.find((d) => d.dateKey === dateKey) ?? null;

  const windows = useMemo(
    () => (selectedDay ? windowsForDay(availability, selectedDay.dayOfWeek) : []),
    [availability, selectedDay],
  );
  const dayBookedRanges: BookedRange[] = useMemo(
    () =>
      dateKey
        ? bookedRanges.map((b) => bookingToDayRange(b, dateKey)).filter((r): r is BookedRange => r !== null)
        : [],
    [dateKey, bookedRanges],
  );

  const nowMinutes = dateKey ? nowMinutesIfToday(dateKey) : null;

  const arriveOptions = useMemo(() => generateStartTimeOptions(windows), [windows]);
  const arriveWheelOptions: WheelOption[] = useMemo(
    () =>
      arriveOptions.map((t) => {
        const startMin = timeToMinutes(t);
        const blocked =
          (nowMinutes !== null && startMin < nowMinutes) ||
          overlapsAny(dayBookedRanges, startMin, startMin + MIN_BOOKING_HOURS * 60);
        return { value: t, label: formatTime12h(t), disabled: blocked };
      }),
    [arriveOptions, nowMinutes, dayBookedRanges],
  );
  const allArriveBlocked = arriveWheelOptions.length > 0 && arriveWheelOptions.every((o) => o.disabled);

  const leaveOptions = useMemo(
    () => (arriveTime ? generateEndTimeOptions(windows, arriveTime) : []),
    [windows, arriveTime],
  );
  const leaveWheelOptions: WheelOption[] = useMemo(
    () =>
      arriveTime
        ? leaveOptions.map((t) => ({
            value: t,
            label: formatTime12h(t),
            disabled: overlapsAny(dayBookedRanges, timeToMinutes(arriveTime), timeToMinutes(t)),
          }))
        : [],
    [leaveOptions, dayBookedRanges, arriveTime],
  );

  // Pick a sensible Arrive the moment a day's options are known — a wheel
  // always shows a value, unlike a blank "Select" dropdown — and default
  // Leave to the minimum 30-minute booking from there.
  useEffect(() => {
    if (arriveTime !== null || arriveWheelOptions.length === 0) return;
    const firstArrive = (arriveWheelOptions.find((o) => !o.disabled) ?? arriveWheelOptions[0]).value;
    setArriveTime(firstArrive);
    const firstLeave = generateEndTimeOptions(windows, firstArrive).find(
      (t) => !overlapsAny(dayBookedRanges, timeToMinutes(firstArrive), timeToMinutes(t)),
    );
    setLeaveTime(firstLeave ?? null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [arriveTime, arriveWheelOptions]);

  // Moving Arrive keeps the current booking *length* rather than resetting
  // it to the minimum — Leave slides along by the same amount, snapping to
  // the nearest still-valid option if that exact length no longer fits.
  function handleArriveChange(next: string) {
    const previousDurationMin =
      arriveTime && leaveTime ? timeToMinutes(leaveTime) - timeToMinutes(arriveTime) : MIN_BOOKING_HOURS * 60;
    setArriveTime(next);

    const candidates = generateEndTimeOptions(windows, next).map((t) => ({
      value: t,
      disabled: overlapsAny(dayBookedRanges, timeToMinutes(next), timeToMinutes(t)),
    }));
    if (candidates.length === 0) {
      setLeaveTime(null);
      return;
    }
    const desiredMin = timeToMinutes(next) + previousDurationMin;
    const enabled = candidates.filter((o) => !o.disabled);
    const pool = enabled.length > 0 ? enabled : candidates;
    const closest = pool.reduce((best, opt) =>
      Math.abs(timeToMinutes(opt.value) - desiredMin) < Math.abs(timeToMinutes(best.value) - desiredMin)
        ? opt
        : best,
    );
    setLeaveTime(closest.value);
  }

  const hours = arriveTime && leaveTime ? (timeToMinutes(leaveTime) - timeToMinutes(arriveTime)) / 60 : 0;

  function handleDatePick(key: string) {
    setDateKey(key);
    setArriveTime(null);
    setLeaveTime(null);
  }

  const canSubmit =
    !!dateKey &&
    !!arriveTime &&
    !!leaveTime &&
    hours >= MIN_BOOKING_HOURS &&
    hours <= MAX_BOOKING_HOURS &&
    !!vehicleType &&
    (!needsConnector || !!connectorType);

  async function handleReserve() {
    if (!dateKey || !arriveTime || !leaveTime || !vehicleType) return;

    if (!currentUserId) {
      const params = new URLSearchParams({
        date: dateKey,
        start: arriveTime,
        end: leaveTime,
        vehicle: vehicleType,
        ...(connectorType ? { connector: connectorType } : {}),
      });
      const next = `/spots/${spot.id}?${params.toString()}`;
      router.push(`/login?next=${encodeURIComponent(next)}`);
      return;
    }

    setReserveStatus("loading");
    const result = await createBookingAction({
      spotId: spot.id,
      dateKey,
      startTime: arriveTime,
      endTime: leaveTime,
      vehicleType,
      connectorType: needsConnector ? connectorType : null,
    });

    if (!result.ok) {
      setReserveStatus("error");
      toast.error(result.code === "slot_taken" ? "That slot was just taken" : "Couldn't book this spot", {
        description: result.error,
      });
      if (result.code === "slot_taken") {
        setArriveTime(null);
        setLeaveTime(null);
        router.refresh();
      }
      return;
    }

    setReserveStatus("success");
    setTimeout(() => router.push(`/checkout/${result.data.bookingId}`), 350);
  }

  if (isHost) {
    return (
      <Card className="ring-1 ring-foreground/10">
        <CardContent className="py-5 text-center text-sm text-muted-foreground">
          This is your listing.
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="ring-1 ring-foreground/10">
      <CardContent className="space-y-5 py-5">
        <p className="text-h2 font-semibold tabular-nums text-foreground">
          ₹{spot.price_per_hour}
          <span className="text-base font-normal text-muted-foreground"> /hr</span>
        </p>

        <div className="relative space-y-2">
          <p className="text-sm font-medium text-foreground">Date</p>
          <CoachPill
            id="spot-pick-time"
            text="Pick your time here"
            dismissOn={dateKey}
            className="absolute -top-9 right-0"
          />
          <div className="flex gap-1.5 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {days.map((d) => (
              <button
                key={d.dateKey}
                type="button"
                disabled={!d.available}
                title={d.available ? undefined : `Not available on ${weekdayNameFor(d.dayOfWeek)}s`}
                onClick={() => handleDatePick(d.dateKey)}
                className={`flex h-16 w-14 shrink-0 flex-col items-center justify-center rounded-lg border text-xs transition-colors ${
                  dateKey === d.dateKey
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border text-foreground hover:bg-muted"
                } disabled:cursor-not-allowed disabled:opacity-40`}
              >
                <span>{d.weekday}</span>
                <span className="font-semibold">{d.label}</span>
              </button>
            ))}
          </div>
        </div>

        {selectedDay ? (
          allArriveBlocked ? (
            <p className="rounded-lg bg-muted px-3 py-2.5 text-sm text-muted-foreground">
              No times left today — try another date.
            </p>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <p className="text-center text-sm font-medium text-foreground">Arrive</p>
                  <WheelPicker
                    ariaLabel="Arrival time"
                    options={arriveWheelOptions}
                    value={arriveTime ?? arriveWheelOptions[0]?.value ?? ""}
                    onChange={handleArriveChange}
                  />
                </div>
                <div className="space-y-1.5">
                  <p className="text-center text-sm font-medium text-foreground">Leave</p>
                  {arriveTime && leaveWheelOptions.length > 0 ? (
                    <WheelPicker
                      ariaLabel="Departure time"
                      options={leaveWheelOptions}
                      value={leaveTime ?? leaveWheelOptions[0].value}
                      onChange={setLeaveTime}
                    />
                  ) : (
                    <div className="flex h-[220px] items-center justify-center text-sm text-muted-foreground">
                      Pick Arrive first
                    </div>
                  )}
                </div>
              </div>

              {hours > 0 ? (
                <p className="text-center text-lg font-semibold tabular-nums text-foreground">
                  {formatDuration(hours)} · ₹{formatRupees(computeBookingPrice(spot.price_per_hour, hours).total)}
                </p>
              ) : null}
            </>
          )
        ) : null}

        {knowsVehicle && viewerVehicle ? (
          <div className="flex items-center justify-between gap-2 rounded-lg bg-muted px-3 py-2">
            <p className="flex items-center gap-2 text-sm text-foreground">
              {viewerVehicle.category === "2W" ? (
                <Bike className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              ) : (
                <Car className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              )}
              Booking for your {viewerVehicle.shortLabel}
            </p>
            <Link href="/profile" className="shrink-0 text-xs font-medium text-primary hover:underline">
              Not this one?
            </Link>
          </div>
        ) : (
          <div className="space-y-2">
            <p className="text-sm font-medium text-foreground">Vehicle</p>
            <div className="flex flex-wrap gap-2">
              {VEHICLE_OPTIONS.filter((o) => spot.vehicle_types.includes(o.value)).map((option) => (
                <ChipToggle
                  key={option.value}
                  selected={vehicleType === option.value}
                  onClick={() => setVehicleType(option.value)}
                >
                  {option.label}
                </ChipToggle>
              ))}
            </div>
            <Link href="/profile" className="text-xs text-muted-foreground hover:text-foreground hover:underline">
              Add your vehicle in your profile to skip this next time
            </Link>
          </div>
        )}

        {needsConnector && knowsVehicle && viewerVehicle && hours > 0
          ? (() => {
              const addedKm = estimateChargeAddedKm(viewerVehicle, spot, hours);
              return addedKm ? (
                <p className="text-sm text-muted-foreground">
                  {formatDuration(hours)} here adds about{" "}
                  <span className="font-medium text-foreground">{addedKm} km</span> (approx)
                </p>
              ) : null;
            })()
          : null}

        {hours > 0 ? <PriceBreakdown hours={hours} pricePerHour={spot.price_per_hour} /> : null}

        <AsyncButton
          size="lg"
          className="w-full"
          disabled={!canSubmit}
          status={reserveStatus}
          onErrorSettled={() => setReserveStatus("idle")}
          onClick={handleReserve}
          idleLabel="Reserve"
          loadingLabel="Reserving…"
          successLabel="Reserved"
        />
        <div className="space-y-2 rounded-lg bg-muted/60 p-3 text-xs text-muted-foreground">
          <p className="flex items-center gap-2 font-medium text-foreground">
            <ShieldCheck className="size-4 shrink-0 text-primary" aria-hidden="true" />
            Protected booking
          </p>
          <ul className="space-y-1 pl-6">
            <li>Secure payment — you won&apos;t be charged until the next step.</li>
            <li>Free cancellation up to {FREE_CANCELLATION_WINDOW_HOURS} hours before your start time.</li>
            <li>
              Need help?{" "}
              <Link href="/contact" className="font-medium text-primary hover:underline">
                Contact support
              </Link>
              .
            </li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}
