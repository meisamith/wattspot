import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthCard } from "@/components/auth/auth-card";
import { LoginForm } from "@/features/auth/login-form";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";

export const metadata: Metadata = {
  title: "Log in",
  description: "Log in to WattSpot to book a spot or manage your listings.",
};

export default function LoginPage() {
  return (
    <AuthCard title="Welcome back" description="Log in to book a spot or manage your listings.">
      <Suspense fallback={<LoadingSkeleton count={3} />}>
        <LoginForm />
      </Suspense>
    </AuthCard>
  );
}
