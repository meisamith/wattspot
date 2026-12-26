import type { Metadata } from "next";
import { AuthCard } from "@/components/auth/auth-card";
import { ResetPasswordForm } from "@/features/auth/reset-password-form";

export const metadata: Metadata = {
  title: "Reset password",
  description: "Choose a new WattSpot password.",
  robots: { index: false },
};

export default function ResetPasswordPage() {
  return (
    <AuthCard title="Choose a new password" description="Make it something you'll remember.">
      <ResetPasswordForm />
    </AuthCard>
  );
}
