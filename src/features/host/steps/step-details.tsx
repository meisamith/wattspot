"use client";

import type { UseFormReturn } from "react-hook-form";
import { Info } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field, FieldGroup, FieldLabel, FieldError, FieldDescription } from "@/components/ui/field";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { ChipToggle } from "@/components/shared/chip-toggle";
import {
  VEHICLE_OPTIONS,
  CONNECTOR_OPTIONS,
  POWER_PRESETS_KW,
  AMENITY_OPTIONS,
} from "@/lib/spot-options";
import type { WizardFormValues } from "@/features/host/types";
import type { ConnectorType, VehicleType } from "@/types/database";

function toggleInArray<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

export function StepDetails({ form }: { form: UseFormReturn<WizardFormValues> }) {
  const { register, setValue, watch, formState: { errors } } = form;

  const category = watch("category");
  const vehicleTypes = watch("vehicleTypes");
  const covered = watch("covered");
  const slots = watch("slots");
  const connectorTypes = watch("connectorTypes");
  const powerKw = watch("powerKw");
  const amenities = watch("amenities");

  const showParking = category === "parking" || category === "both";
  const showCharger = category === "charger" || category === "both";

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-foreground">Tell us more</h2>
        <p className="text-sm text-muted-foreground">
          These details help drivers know exactly what to expect.
        </p>
      </div>

      <FieldGroup>
        <Field>
          <FieldLabel>Vehicle types allowed</FieldLabel>
          <div className="flex flex-wrap gap-2">
            {VEHICLE_OPTIONS.map((option) => (
              <ChipToggle
                key={option.value}
                selected={vehicleTypes.includes(option.value)}
                onClick={() =>
                  setValue(
                    "vehicleTypes",
                    toggleInArray<VehicleType>(vehicleTypes, option.value),
                    { shouldValidate: true, shouldDirty: true },
                  )
                }
              >
                {option.label}
              </ChipToggle>
            ))}
          </div>
          <FieldError errors={[errors.vehicleTypes]} />
        </Field>

        {showParking ? (
          <>
            <Field>
              <FieldLabel>Covered or open?</FieldLabel>
              <div className="flex gap-2">
                <ChipToggle
                  selected={covered === true}
                  onClick={() => setValue("covered", true, { shouldValidate: true, shouldDirty: true })}
                >
                  Covered
                </ChipToggle>
                <ChipToggle
                  selected={covered === false}
                  onClick={() => setValue("covered", false, { shouldValidate: true, shouldDirty: true })}
                >
                  Open
                </ChipToggle>
              </div>
              <FieldError errors={[errors.covered]} />
            </Field>

            <Field>
              <FieldLabel htmlFor="slots">How many vehicles can park?</FieldLabel>
              <Input
                id="slots"
                type="number"
                inputMode="numeric"
                min={1}
                className="h-11"
                placeholder="e.g. 2"
                value={slots ?? ""}
                onChange={(e) =>
                  setValue("slots", e.target.value === "" ? null : Number(e.target.value), {
                    shouldValidate: true,
                    shouldDirty: true,
                  })
                }
                aria-invalid={!!errors.slots}
              />
              <FieldError errors={[errors.slots]} />
            </Field>

            <Field>
              <FieldLabel htmlFor="sizeNotes">Size notes (optional)</FieldLabel>
              <Textarea
                id="sizeNotes"
                placeholder="e.g. Fits sedans and hatchbacks, not SUVs"
                {...register("sizeNotes")}
              />
            </Field>
          </>
        ) : null}

        {showCharger ? (
          <>
            <Field>
              <FieldLabel>Connector types</FieldLabel>
              <div className="flex flex-wrap gap-2">
                {CONNECTOR_OPTIONS.map((option) => (
                  <div key={option.value} className="inline-flex items-center gap-1">
                    <ChipToggle
                      selected={connectorTypes.includes(option.value)}
                      onClick={() =>
                        setValue(
                          "connectorTypes",
                          toggleInArray<ConnectorType>(connectorTypes, option.value),
                          { shouldValidate: true, shouldDirty: true },
                        )
                      }
                    >
                      {option.label}
                    </ChipToggle>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button
                          type="button"
                          className="flex size-6 items-center justify-center rounded-full text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          aria-label={`What is ${option.label}?`}
                        >
                          <Info className="size-3.5" />
                        </button>
                      </TooltipTrigger>
                      <TooltipContent>{option.help}</TooltipContent>
                    </Tooltip>
                  </div>
                ))}
              </div>
              <FieldError errors={[errors.connectorTypes]} />
            </Field>

            <Field>
              <FieldLabel htmlFor="powerKw">Charger power (kW)</FieldLabel>
              <div className="flex flex-wrap gap-2">
                {POWER_PRESETS_KW.map((preset) => (
                  <ChipToggle
                    key={preset}
                    selected={powerKw === preset}
                    onClick={() =>
                      setValue("powerKw", preset, { shouldValidate: true, shouldDirty: true })
                    }
                  >
                    {preset} kW
                  </ChipToggle>
                ))}
              </div>
              <Input
                id="powerKw"
                type="number"
                inputMode="decimal"
                min={0.1}
                step={0.1}
                className="h-11"
                placeholder="Or enter the exact power"
                value={powerKw ?? ""}
                onChange={(e) =>
                  setValue("powerKw", e.target.value === "" ? null : Number(e.target.value), {
                    shouldValidate: true,
                    shouldDirty: true,
                  })
                }
                aria-invalid={!!errors.powerKw}
              />
              <FieldError errors={[errors.powerKw]} />
            </Field>
          </>
        ) : null}

        <Field>
          <FieldLabel>Amenities (optional)</FieldLabel>
          <div className="flex flex-wrap gap-2">
            {AMENITY_OPTIONS.map((option) => (
              <ChipToggle
                key={option.value}
                selected={amenities.includes(option.value)}
                onClick={() =>
                  setValue("amenities", toggleInArray<string>(amenities, option.value), {
                    shouldDirty: true,
                  })
                }
              >
                {option.label}
              </ChipToggle>
            ))}
          </div>
          <FieldDescription>Pick anything that applies — it helps your listing stand out.</FieldDescription>
        </Field>

        <Field>
          <FieldLabel htmlFor="arrivalNotes">How to find your spot (optional)</FieldLabel>
          <Textarea
            id="arrivalNotes"
            placeholder="e.g. Ring the bell at gate 2, park is just behind the building"
            {...register("arrivalNotes")}
          />
          <FieldDescription>
            Shown to drivers before they arrive — helps them find it without calling you.
          </FieldDescription>
        </Field>
      </FieldGroup>
    </div>
  );
}
