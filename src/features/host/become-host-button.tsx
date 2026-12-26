"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { becomeHostAction } from "./actions";

export function BecomeHostButton({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleClick() {
    setLoading(true);
    const result = await becomeHostAction();
    setLoading(false);

    if (!result.ok) {
      toast.error("Couldn't switch you to a host account", { description: result.error });
      return;
    }

    router.refresh();
  }

  return (
    <Button size="lg" onClick={handleClick} disabled={loading}>
      {loading ? "Setting up…" : children}
    </Button>
  );
}
