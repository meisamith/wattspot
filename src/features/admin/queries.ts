import "server-only";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

// Every exported function here either reads broadly (bypassing the
// row-level restrictions RLS would otherwise apply to a normal user) or, in
// getAdminUsers's case, uses the service-role client directly. The admin
// page already gates access before calling these, but that must never be
// the *only* check — a future caller that forgets to gate first would
// otherwise leak every user's data. Each function re-checks here too.
class NotAdminError extends Error {
  constructor() {
    super("Not authorized — admin access required.");
  }
}

async function assertAdmin(): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new NotAdminError();

  const { data: profile } = await supabase.from("profiles").select("is_admin").eq("id", user.id).single();
  if (!profile?.is_admin) throw new NotAdminError();
}

export type AdminStats = {
  userCount: number;
  spotCount: number;
  bookingCount: number;
  totalRevenue: number;
  platformFeesEarned: number;
};

export async function getAdminStats(): Promise<AdminStats> {
  await assertAdmin();
  const supabase = await createClient();

  const [{ count: userCount }, { count: spotCount }, { count: bookingCount }, { data: totals }] =
    await Promise.all([
      supabase.from("profiles").select("*", { count: "exact", head: true }),
      supabase.from("spots").select("*", { count: "exact", head: true }),
      supabase.from("bookings").select("*", { count: "exact", head: true }),
      supabase.rpc("admin_booking_totals"),
    ]);

  const row = totals?.[0];

  return {
    userCount: userCount ?? 0,
    spotCount: spotCount ?? 0,
    bookingCount: bookingCount ?? 0,
    totalRevenue: row?.total_revenue ?? 0,
    platformFeesEarned: row?.platform_fees_earned ?? 0,
  };
}

export type AdminUserRow = {
  id: string;
  fullName: string | null;
  email: string | null;
  phone: string | null;
  isHost: boolean;
  isDriver: boolean;
  isAdmin: boolean;
  createdAt: string;
};

// Emails live in auth.users, which RLS can't expose — this is the one place
// the admin (service-role) client is used, strictly to read email addresses
// for already-admin-verified callers.
export async function getAdminUsers(): Promise<AdminUserRow[]> {
  await assertAdmin();
  const supabase = await createClient();
  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, full_name, phone, is_host, is_driver, is_admin, created_at")
    .order("created_at", { ascending: false })
    .limit(500);

  const admin = createAdminClient();
  const { data: authUsers } = await admin.auth.admin.listUsers({ perPage: 1000 });
  const emailById = new Map(authUsers.users.map((u) => [u.id, u.email ?? null]));

  return (profiles ?? []).map((p) => ({
    id: p.id,
    fullName: p.full_name,
    email: emailById.get(p.id) ?? null,
    phone: p.phone,
    isHost: p.is_host,
    isDriver: p.is_driver,
    isAdmin: p.is_admin,
    createdAt: p.created_at,
  }));
}

export type AdminSpotRow = {
  id: string;
  title: string;
  city: string;
  hostName: string | null;
  pricePerHour: number;
  isActive: boolean;
  avgRating: number;
  reviewCount: number;
  createdAt: string;
};

export async function getAdminSpots(): Promise<AdminSpotRow[]> {
  await assertAdmin();
  const supabase = await createClient();
  const { data } = await supabase
    .from("spots")
    .select("id, title, city, price_per_hour, is_active, avg_rating, review_count, created_at, host:profiles(full_name)")
    .order("created_at", { ascending: false })
    .limit(500);

  return ((data ?? []) as unknown as (AdminSpotsSelect)[]).map((s) => ({
    id: s.id,
    title: s.title,
    city: s.city,
    hostName: s.host?.full_name ?? null,
    pricePerHour: s.price_per_hour,
    isActive: s.is_active,
    avgRating: s.avg_rating,
    reviewCount: s.review_count,
    createdAt: s.created_at,
  }));
}

type AdminSpotsSelect = {
  id: string;
  title: string;
  city: string;
  price_per_hour: number;
  is_active: boolean;
  avg_rating: number;
  review_count: number;
  created_at: string;
  host: { full_name: string | null } | null;
};

export type AdminBookingRow = {
  id: string;
  spotTitle: string;
  driverName: string | null;
  startAt: string;
  status: string;
  total: number;
  platformFee: number;
};

export async function getAdminBookings(): Promise<AdminBookingRow[]> {
  await assertAdmin();
  const supabase = await createClient();
  const { data } = await supabase
    .from("bookings")
    .select("id, start_at, status, total, platform_fee, spots(title), driver:profiles(full_name)")
    .order("start_at", { ascending: false })
    .limit(500);

  return ((data ?? []) as unknown as AdminBookingsSelect[]).map((b) => ({
    id: b.id,
    spotTitle: b.spots?.title ?? "Deleted spot",
    driverName: b.driver?.full_name ?? null,
    startAt: b.start_at,
    status: b.status,
    total: b.total,
    platformFee: b.platform_fee,
  }));
}

type AdminBookingsSelect = {
  id: string;
  start_at: string;
  status: string;
  total: number;
  platform_fee: number;
  spots: { title: string } | null;
  driver: { full_name: string | null } | null;
};

export type AdminFeedbackRow = {
  id: string;
  authorName: string | null;
  email: string | null;
  rating: number | null;
  category: string | null;
  message: string;
  createdAt: string;
};

export async function getAdminFeedback(): Promise<AdminFeedbackRow[]> {
  await assertAdmin();
  const supabase = await createClient();
  const { data } = await supabase
    .from("feedback")
    .select("id, rating, category, message, email, created_at, author:profiles(full_name)")
    .order("created_at", { ascending: false })
    .limit(500);

  return ((data ?? []) as unknown as AdminFeedbackSelect[]).map((f) => ({
    id: f.id,
    authorName: f.author?.full_name ?? null,
    email: f.email,
    rating: f.rating,
    category: f.category,
    message: f.message,
    createdAt: f.created_at,
  }));
}

type AdminFeedbackSelect = {
  id: string;
  rating: number | null;
  category: string | null;
  message: string;
  email: string | null;
  created_at: string;
  author: { full_name: string | null } | null;
};
