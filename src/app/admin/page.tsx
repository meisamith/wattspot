import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { BriefcaseBusiness, CalendarCheck, IndianRupee, Users, Wallet } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Container } from "@/components/shared/container";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  getAdminBookings,
  getAdminFeedback,
  getAdminSpots,
  getAdminStats,
  getAdminUsers,
} from "@/features/admin/queries";
import {
  AdminBookingsTable,
  AdminFeedbackTable,
  AdminSpotsTable,
  AdminUsersTable,
} from "@/features/admin/tables";
import { formatRupees } from "@/lib/money";

export const metadata: Metadata = {
  title: "Admin",
  description: "Platform-wide stats and management for WattSpot.",
  robots: { index: false },
};

export default async function AdminPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/admin");

  const { data: profile } = await supabase.from("profiles").select("is_admin").eq("id", user.id).single();
  if (!profile?.is_admin) notFound();

  const [stats, users, spots, bookings, feedback] = await Promise.all([
    getAdminStats(),
    getAdminUsers(),
    getAdminSpots(),
    getAdminBookings(),
    getAdminFeedback(),
  ]);

  return (
    <Container className="max-w-6xl space-y-8 py-8 sm:py-12">
      <PageHeader title="Admin" description="Platform-wide stats and management." />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard icon={Users} label="Users" value={String(stats.userCount)} />
        <StatCard icon={BriefcaseBusiness} label="Spots" value={String(stats.spotCount)} />
        <StatCard icon={CalendarCheck} label="Bookings" value={String(stats.bookingCount)} />
        <StatCard
          icon={Wallet}
          label="Total revenue"
          value={`₹${formatRupees(stats.totalRevenue)}`}
          hint="Confirmed + completed"
        />
        <StatCard
          icon={IndianRupee}
          label="Platform fees earned"
          value={`₹${formatRupees(stats.platformFeesEarned)}`}
        />
      </div>

      <Tabs defaultValue="users">
        <TabsList>
          <TabsTrigger value="users">Users ({users.length})</TabsTrigger>
          <TabsTrigger value="spots">Spots ({spots.length})</TabsTrigger>
          <TabsTrigger value="bookings">Bookings ({bookings.length})</TabsTrigger>
          <TabsTrigger value="feedback">Feedback ({feedback.length})</TabsTrigger>
        </TabsList>
        <TabsContent value="users" className="mt-4">
          <AdminUsersTable users={users} />
        </TabsContent>
        <TabsContent value="spots" className="mt-4">
          <AdminSpotsTable spots={spots} />
        </TabsContent>
        <TabsContent value="bookings" className="mt-4">
          <AdminBookingsTable bookings={bookings} />
        </TabsContent>
        <TabsContent value="feedback" className="mt-4">
          <AdminFeedbackTable feedback={feedback} />
        </TabsContent>
      </Tabs>
    </Container>
  );
}
