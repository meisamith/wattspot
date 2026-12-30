import { HomeExplore } from "@/features/landing/home-explore";
import { getActiveTripForPill } from "@/features/booking/active-trip";
import { createClient } from "@/lib/supabase/server";

export default async function Home() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const activeTrip = user ? await getActiveTripForPill(supabase, user.id) : null;

  return (
    <HomeExplore
      activeTrip={activeTrip?.booking ?? null}
      canExtend={activeTrip?.canExtend ?? false}
    />
  );
}
