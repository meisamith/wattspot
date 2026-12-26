import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthCard } from "@/components/auth/auth-card";
import { SignupForm } from "@/features/auth/signup-form";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";

export const metadata: Metadata = {
  title: "Sign up",
  description: "Create a WattSpot account to book a spot nearby or list your own and start earning.",
};

export default function SignupPage() {
  return (
    <AuthCard
      title="Create your account"
      description="Find a spot nearby, or list your own and start earning."
    >
      <Suspense fallback={<LoadingSkeleton count={4} />}>
        <SignupForm />
      </Suspense>
    </AuthCard>
  );
}
