"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import type { UseFormReturn } from "react-hook-form";
import { LocateFixed, Loader2, Search } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Field, FieldGroup, FieldLabel, FieldError, FieldDescription } from "@/components/ui/field";
import {
  searchAddress,
  reverseGeocode,
  localityFromResult,
  cityFromResult,
  type NominatimResult,
} from "@/lib/geocode";
import type { WizardFormValues } from "@/features/host/types";

const LocationMap = dynamic(() => import("@/features/host/location-map"), {
  ssr: false,
  loading: () => <Skeleton className="h-64 w-full rounded-xl sm:h-80" />,
});

export function StepLocation({ form }: { form: UseFormReturn<WizardFormValues> }) {
  const {
    register,
    setValue,
    watch,
    formState: { errors },
  } = form;

  const lat = watch("lat");
  const lng = watch("lng");

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<NominatimResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [locating, setLocating] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const skipNextSearchRef = useRef(false);

  useEffect(() => {
    if (skipNextSearchRef.current) {
      skipNextSearchRef.current = false;
      return;
    }
    if (query.trim().length < 3) {
      setResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setSearching(true);
      try {
        const found = await searchAddress(query, controller.signal);
        setResults(found);
        setShowResults(true);
      } catch {
        // A cancelled/failed search just means no suggestions — not worth a toast.
      } finally {
        if (!controller.signal.aborted) setSearching(false);
      }
    }, 450);

    return () => clearTimeout(timer);
  }, [query]);

  function applyResult(result: NominatimResult) {
    setValue("lat", Number(result.lat), { shouldValidate: true, shouldDirty: true });
    setValue("lng", Number(result.lon), { shouldValidate: true, shouldDirty: true });
    setValue("locality", localityFromResult(result), { shouldDirty: true });
    setValue("city", cityFromResult(result), { shouldDirty: true });
    skipNextSearchRef.current = true;
    setQuery(result.display_name);
    setShowResults(false);
    setResults([]);
  }

  async function handlePinMoved(newLat: number, newLng: number) {
    setValue("lat", newLat, { shouldValidate: true, shouldDirty: true });
    setValue("lng", newLng, { shouldValidate: true, shouldDirty: true });
    try {
      const result = await reverseGeocode(newLat, newLng);
      if (result) {
        setValue("locality", localityFromResult(result), { shouldDirty: true });
        setValue("city", cityFromResult(result), { shouldDirty: true });
        skipNextSearchRef.current = true;
        setQuery(result.display_name);
        setShowResults(false);
        setResults([]);
      }
    } catch {
      // Keep the pin's coordinates even if we can't fill in the address text.
    }
  }

  function handleUseCurrentLocation() {
    if (!navigator.geolocation) {
      toast.error("Location isn't available", {
        description: "Your browser doesn't support this. Please search for your address instead.",
      });
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        await handlePinMoved(position.coords.latitude, position.coords.longitude);
        setLocating(false);
      },
      () => {
        setLocating(false);
        toast.error("Couldn't get your location", {
          description: "Please allow location access, or search for your address instead.",
        });
      },
      { enableHighAccuracy: true, timeout: 8000 },
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-foreground">Where is it?</h2>
        <p className="text-sm text-muted-foreground">
          Search for the address, or drop the pin exactly where drivers should go.
        </p>
      </div>

      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="title">Title</FieldLabel>
          <Input
            id="title"
            className="h-11"
            placeholder="e.g. Covered parking near Kuvempunagar"
            aria-invalid={!!errors.title}
            {...register("title")}
          />
          <FieldError errors={[errors.title]} />
        </Field>

        <Field>
          <FieldLabel htmlFor="address-search">Search for the address</FieldLabel>
          <div className="relative">
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="address-search"
                className="h-11 pl-9"
                placeholder="Start typing an address or landmark…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onFocus={() => results.length > 0 && setShowResults(true)}
                autoComplete="off"
              />
              {searching ? (
                <Loader2
                  className="absolute top-1/2 right-3 size-4 -translate-y-1/2 animate-spin text-muted-foreground"
                  aria-hidden="true"
                />
              ) : null}
            </div>
            {showResults && results.length > 0 ? (
              <ul className="absolute z-10 mt-1 w-full overflow-hidden rounded-lg border border-border bg-popover shadow-md">
                {results.map((result, i) => (
                  <li key={`${result.lat}-${result.lon}-${i}`}>
                    <button
                      type="button"
                      className="block w-full px-3 py-2.5 text-left text-sm hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
                      onClick={() => applyResult(result)}
                    >
                      {result.display_name}
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          <FieldDescription>Results are limited to India.</FieldDescription>
        </Field>

        <Button
          type="button"
          variant="outline"
          onClick={handleUseCurrentLocation}
          disabled={locating}
          className="w-full sm:w-auto"
        >
          {locating ? <Loader2 className="animate-spin" /> : <LocateFixed />}
          {locating ? "Finding you…" : "Use my current location"}
        </Button>

        <Field>
          <FieldLabel>Drag the pin to the exact spot</FieldLabel>
          <LocationMap lat={lat} lng={lng} onChange={handlePinMoved} />
          <FieldError errors={[errors.lat]} />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="locality">Area / locality</FieldLabel>
            <Input
              id="locality"
              className="h-11"
              placeholder="e.g. Kuvempunagar"
              aria-invalid={!!errors.locality}
              {...register("locality")}
            />
            <FieldError errors={[errors.locality]} />
          </Field>
          <Field>
            <FieldLabel htmlFor="city">City</FieldLabel>
            <Input
              id="city"
              className="h-11"
              placeholder="e.g. Mysuru"
              aria-invalid={!!errors.city}
              {...register("city")}
            />
            <FieldError errors={[errors.city]} />
          </Field>
        </div>
      </FieldGroup>
    </div>
  );
}
