"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { AsyncButton, type AsyncButtonStatus } from "@/components/shared/async-button";
import { formatDateTimeIST } from "@/lib/datetime";
import { formatRupees } from "@/lib/money";
import { loadRazorpayScript } from "@/lib/razorpay-checkout";
import { PriceBreakdown } from "./price-breakdown";

const HOLD_MINUTES = 10;

function formatCountdown(ms: number): string {
  const totalSeconds = Math.ceil(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function useCountdown(createdAtIso: string): number {
  const deadline = useMemo(
    () => new Date(createdAtIso).getTime() + HOLD_MINUTES * 60 * 1000,
    [createdAtIso],
  );
  const [remainingMs, setRemainingMs] = useState(() => deadline - Date.now());

  useEffect(() => {
    const interval = setInterval(() => setRemainingMs(deadline - Date.now()), 1000);
    return () => clearInterval(interval);
  }, [deadline]);

  return Math.max(0, remainingMs);
}

export function CheckoutClient({
  bookingId,
  spotTitle,
  place,
  startAt,
  endAt,
  hours,
  pricePerHour,
  total,
  vehicleType,
  connectorType,
  createdAt,
  userName,
  userEmail,
  userPhone,
}: {
  bookingId: string;
  spotTitle: string;
  place: string;
  startAt: string;
  endAt: string;
  hours: number;
  pricePerHour: number;
  total: number;
  vehicleType: string | null;
  connectorType: string | null;
  createdAt: string;
  userName: string;
  userEmail: string;
  userPhone: string;
}) {
  const router = useRouter();
  const remainingMs = useCountdown(createdAt);
  const expired = remainingMs <= 0;
  const [payStatus, setPayStatus] = useState<AsyncButtonStatus>("idle");
  const [paymentFailed, setPaymentFailed] = useState(false);

  useEffect(() => {
    if (!expired) return;
    const timer = setTimeout(() => router.refresh(), 1000);
    return () => clearTimeout(timer);
  }, [expired, router]);

  async function handlePay() {
    setPaymentFailed(false);
    setPayStatus("loading");
    try {
      await loadRazorpayScript();

      const orderRes = await fetch("/api/razorpay/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingId }),
      });
      const orderData = await orderRes.json();

      if (!orderRes.ok) {
        if (orderData.alreadyPaid) {
          router.push(`/bookings/${bookingId}`);
          return;
        }
        if (orderData.expired) {
          router.refresh();
          return;
        }
        throw new Error(orderData.error ?? "Couldn't start payment.");
      }

      if (!window.Razorpay) {
        throw new Error("Payment script didn't load. Please try again.");
      }

      const rzp = new window.Razorpay({
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency,
        order_id: orderData.orderId,
        name: "WattSpot",
        description: spotTitle,
        prefill: { name: userName, email: userEmail, contact: userPhone },
        theme: { color: "#16A34A" },
        handler: async (response) => {
          const verifyRes = await fetch("/api/razorpay/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ bookingId, ...response }),
          });
          const verifyData = await verifyRes.json().catch(() => ({}));
          if (!verifyRes.ok) {
            setPayStatus("error");
            setPaymentFailed(true);
            toast.error("Payment verification failed", { description: verifyData.error });
            return;
          }
          setPayStatus("success");
          toast.success("Payment successful!");
          setTimeout(() => router.push(`/bookings/${bookingId}`), 350);
        },
        modal: {
          ondismiss: () => {
            setPayStatus("idle");
            toast.info("Payment cancelled", {
              description: "Your hold is still active until it expires.",
            });
          },
        },
      });

      rzp.on("payment.failed", () => {
        setPayStatus("error");
        setPaymentFailed(true);
      });

      rzp.open();
    } catch (err) {
      setPayStatus("error");
      toast.error("Couldn't start payment", {
        description: err instanceof Error ? err.message : "Please try again.",
      });
    }
  }

  return (
    <div className="space-y-6">
      <Card className="ring-1 ring-foreground/10">
        <CardContent className="space-y-4 py-5">
          <div>
            <h2 className="font-semibold text-foreground">{spotTitle}</h2>
            <p className="text-sm text-muted-foreground">{place}</p>
          </div>
          <Separator />
          <div className="space-y-1 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Starts</span>
              <span className="text-foreground">{formatDateTimeIST(startAt)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Ends</span>
              <span className="text-foreground">{formatDateTimeIST(endAt)}</span>
            </div>
            {vehicleType ? (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Vehicle</span>
                <span className="text-foreground">{vehicleType}</span>
              </div>
            ) : null}
            {connectorType ? (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Connector</span>
                <span className="text-foreground">{connectorType}</span>
              </div>
            ) : null}
          </div>
          <Separator />
          <PriceBreakdown hours={hours} pricePerHour={pricePerHour} />
        </CardContent>
      </Card>

      <p className="text-xs text-muted-foreground">
        Free cancellation up to 2 hours before your start time, full refund. After that, no refund.
      </p>

      {expired ? (
        <Card className="border-destructive/30 bg-destructive/5 ring-1 ring-destructive/20">
          <CardContent className="space-y-3 py-5 text-center">
            <p className="font-medium text-foreground">This hold has expired</p>
            <p className="text-sm text-muted-foreground">Please go back and pick a new time.</p>
          </CardContent>
        </Card>
      ) : (
        <Card className="ring-1 ring-foreground/10">
          <CardContent className="space-y-3 py-5 text-center">
            <p className="text-sm text-muted-foreground">
              Complete payment within{" "}
              <span className="font-semibold tabular-nums text-foreground">{formatCountdown(remainingMs)}</span> or
              this hold will be released.
            </p>
            {paymentFailed ? (
              <p className="text-sm text-destructive">Payment didn&apos;t go through. You can try again.</p>
            ) : null}
            <AsyncButton
              size="lg"
              className="w-full"
              status={payStatus}
              onErrorSettled={() => setPayStatus("idle")}
              onClick={handlePay}
              idleLabel={`Pay ₹${formatRupees(total)}`}
              loadingLabel="Opening payment…"
              successLabel="Paid"
            />
            <p className="text-xs text-muted-foreground">
              Supports UPI, cards and netbanking (Razorpay test mode).
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
