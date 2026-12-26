"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/skeleton";

const HeroMap = dynamic(() => import("@/features/landing/hero-map"), {
  ssr: false,
  loading: () => <Skeleton className="h-40 w-full rounded-xl sm:h-48" />,
});

export default HeroMap;
