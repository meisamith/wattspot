"use client";

import { useState } from "react";
import Link from "next/link";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MagneticButton } from "@/components/shared/magnetic-button";
import { AnimatedNumber } from "@/components/shared/animated-number";
import { PLATFORM_FEE_RATE } from "@/lib/spot-options";

export function EarningsEstimator() {
  const [rate, setRate] = useState(60);
  const [hoursPerDay, setHoursPerDay] = useState(6);
  const [daysPerMonth, setDaysPerMonth] = useState(20);

  const gross = rate * hoursPerDay * daysPerMonth;
  const afterFee = Math.round(gross * (1 - PLATFORM_FEE_RATE));

  return (
    <Card className="ring-1 ring-foreground/10">
      <CardContent className="space-y-6 py-6">
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium text-foreground">Your rate</span>
            <span className="text-muted-foreground">₹{rate}/hr</span>
          </div>
          <Slider min={10} max={200} step={5} value={[rate]} onValueChange={([v]) => setRate(v)} aria-label="Rate per hour" />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium text-foreground">Hours booked per day</span>
            <span className="text-muted-foreground">{hoursPerDay} hr</span>
          </div>
          <Slider
            min={1}
            max={12}
            step={1}
            value={[hoursPerDay]}
            onValueChange={([v]) => setHoursPerDay(v)}
            aria-label="Hours booked per day"
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium text-foreground">Days per month</span>
            <span className="text-muted-foreground">{daysPerMonth} days</span>
          </div>
          <Slider
            min={1}
            max={30}
            step={1}
            value={[daysPerMonth]}
            onValueChange={([v]) => setDaysPerMonth(v)}
            aria-label="Days per month"
          />
        </div>

        <div className="rounded-xl bg-muted p-4">
          <p className="text-sm text-muted-foreground">Estimated monthly earnings, after WattSpot&apos;s 15% fee</p>
          <p className="mt-1 text-display font-semibold tracking-tight text-foreground">
            ₹<AnimatedNumber value={afterFee} />
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            ₹{gross.toLocaleString("en-IN")} gross − ₹{(gross - afterFee).toLocaleString("en-IN")} platform fee
          </p>
        </div>

        <MagneticButton>
          <Button size="lg" className="w-full" asChild>
            <Link href="/host/new">List your spot</Link>
          </Button>
        </MagneticButton>
      </CardContent>
    </Card>
  );
}
