"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/skeleton";

const SpotMiniMap = dynamic(() => import("@/features/spot/mini-map"), {
  ssr: false,
  loading: () => <Skeleton className="h-56 w-full rounded-xl sm:h-72" />,
});

export default SpotMiniMap;
