"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDateIST, formatDateTimeIST } from "@/lib/datetime";
import { formatRupees } from "@/lib/money";
import { BookingStatusBadge } from "@/features/booking/status-badge";
import { adminToggleSpotActiveAction } from "./actions";
import type { AdminBookingRow, AdminFeedbackRow, AdminSpotRow, AdminUserRow } from "./queries";
import type { BookingStatus } from "@/types/database";

const CATEGORY_LABEL: Record<string, string> = {
  bug: "Bug",
  idea: "Idea",
  love_it: "Love it",
  other: "Other",
};

function useFilteredRows<T>(rows: T[], getText: (row: T) => string) {
  const [query, setQuery] = useState("");
  const filtered = rows.filter((row) => getText(row).toLowerCase().includes(query.toLowerCase()));
  return { query, setQuery, filtered };
}

function TableShell({
  query,
  onQueryChange,
  placeholder,
  total,
  shown,
  children,
}: {
  query: string;
  onQueryChange: (value: string) => void;
  placeholder: string;
  total: number;
  shown: number;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-3">
      <Input
        value={query}
        onChange={(e) => onQueryChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="max-w-sm"
      />
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-sm">{children}</table>
      </div>
      <p className="text-xs text-muted-foreground">
        {shown} of {total}
      </p>
    </div>
  );
}

function Th({ children }: { children: React.ReactNode }) {
  return <th className="px-3 py-2 text-left font-medium whitespace-nowrap text-muted-foreground">{children}</th>;
}

function Td({ children }: { children: React.ReactNode }) {
  return <td className="px-3 py-2 whitespace-nowrap">{children}</td>;
}

export function AdminUsersTable({ users }: { users: AdminUserRow[] }) {
  const { query, setQuery, filtered } = useFilteredRows(
    users,
    (u) => `${u.fullName ?? ""} ${u.email ?? ""} ${u.phone ?? ""}`,
  );

  return (
    <TableShell
      query={query}
      onQueryChange={setQuery}
      placeholder="Search by name, email or phone…"
      total={users.length}
      shown={filtered.length}
    >
      <thead>
        <tr className="border-b border-border bg-muted/50">
          <Th>Name</Th>
          <Th>Email</Th>
          <Th>Phone</Th>
          <Th>Roles</Th>
          <Th>Joined</Th>
        </tr>
      </thead>
      <tbody>
        {filtered.length === 0 ? (
          <tr>
            <td colSpan={5} className="px-3 py-8 text-center text-muted-foreground">
              No users match that search.
            </td>
          </tr>
        ) : (
          filtered.map((u) => (
            <tr key={u.id} className="border-b border-border last:border-0">
              <Td>{u.fullName || "—"}</Td>
              <Td>{u.email || "—"}</Td>
              <Td>{u.phone || "—"}</Td>
              <Td>
                <div className="flex gap-1">
                  {u.isAdmin ? <Badge variant="destructive">Admin</Badge> : null}
                  {u.isHost ? <Badge variant="default">Host</Badge> : null}
                  {u.isDriver ? <Badge variant="secondary">Driver</Badge> : null}
                </div>
              </Td>
              <Td>{formatDateIST(u.createdAt)}</Td>
            </tr>
          ))
        )}
      </tbody>
    </TableShell>
  );
}

export function AdminSpotsTable({ spots }: { spots: AdminSpotRow[] }) {
  const router = useRouter();
  const [pendingId, setPendingId] = useState<string | null>(null);
  const { query, setQuery, filtered } = useFilteredRows(
    spots,
    (s) => `${s.title} ${s.city} ${s.hostName ?? ""}`,
  );

  async function handleToggle(id: string, isActive: boolean) {
    setPendingId(id);
    const result = await adminToggleSpotActiveAction(id, isActive);
    setPendingId(null);

    if (!result.ok) {
      toast.error("Couldn't update listing", { description: result.error });
      return;
    }
    toast.success(isActive ? "Listing unhidden" : "Listing hidden");
    router.refresh();
  }

  return (
    <TableShell
      query={query}
      onQueryChange={setQuery}
      placeholder="Search by title, city or host…"
      total={spots.length}
      shown={filtered.length}
    >
      <thead>
        <tr className="border-b border-border bg-muted/50">
          <Th>Title</Th>
          <Th>City</Th>
          <Th>Host</Th>
          <Th>Price</Th>
          <Th>Rating</Th>
          <Th>Status</Th>
          <Th>Action</Th>
        </tr>
      </thead>
      <tbody>
        {filtered.length === 0 ? (
          <tr>
            <td colSpan={7} className="px-3 py-8 text-center text-muted-foreground">
              No spots match that search.
            </td>
          </tr>
        ) : (
          filtered.map((s) => (
            <tr key={s.id} className="border-b border-border last:border-0">
              <Td>{s.title}</Td>
              <Td>{s.city}</Td>
              <Td>{s.hostName || "—"}</Td>
              <Td>₹{s.pricePerHour}/hr</Td>
              <Td>{s.reviewCount > 0 ? `${s.avgRating.toFixed(1)} (${s.reviewCount})` : "—"}</Td>
              <Td>
                <Badge variant={s.isActive ? "default" : "secondary"}>
                  {s.isActive ? "Active" : "Hidden"}
                </Badge>
              </Td>
              <Td>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={pendingId === s.id}
                  onClick={() => handleToggle(s.id, !s.isActive)}
                >
                  {pendingId === s.id ? "Saving…" : s.isActive ? "Hide" : "Unhide"}
                </Button>
              </Td>
            </tr>
          ))
        )}
      </tbody>
    </TableShell>
  );
}

export function AdminBookingsTable({ bookings }: { bookings: AdminBookingRow[] }) {
  const { query, setQuery, filtered } = useFilteredRows(
    bookings,
    (b) => `${b.spotTitle} ${b.driverName ?? ""} ${b.status}`,
  );

  return (
    <TableShell
      query={query}
      onQueryChange={setQuery}
      placeholder="Search by spot, driver or status…"
      total={bookings.length}
      shown={filtered.length}
    >
      <thead>
        <tr className="border-b border-border bg-muted/50">
          <Th>Spot</Th>
          <Th>Driver</Th>
          <Th>Starts</Th>
          <Th>Status</Th>
          <Th>Total</Th>
          <Th>Platform fee</Th>
        </tr>
      </thead>
      <tbody>
        {filtered.length === 0 ? (
          <tr>
            <td colSpan={6} className="px-3 py-8 text-center text-muted-foreground">
              No bookings match that search.
            </td>
          </tr>
        ) : (
          filtered.map((b) => (
            <tr key={b.id} className="border-b border-border last:border-0">
              <Td>{b.spotTitle}</Td>
              <Td>{b.driverName || "—"}</Td>
              <Td>{formatDateTimeIST(b.startAt)}</Td>
              <Td>
                <BookingStatusBadge status={b.status as BookingStatus} />
              </Td>
              <Td>₹{formatRupees(b.total)}</Td>
              <Td>₹{formatRupees(b.platformFee)}</Td>
            </tr>
          ))
        )}
      </tbody>
    </TableShell>
  );
}

export function AdminFeedbackTable({ feedback }: { feedback: AdminFeedbackRow[] }) {
  const { query, setQuery, filtered } = useFilteredRows(
    feedback,
    (f) => `${f.authorName ?? ""} ${f.email ?? ""} ${f.message} ${f.category ?? ""}`,
  );

  return (
    <TableShell
      query={query}
      onQueryChange={setQuery}
      placeholder="Search feedback…"
      total={feedback.length}
      shown={filtered.length}
    >
      <thead>
        <tr className="border-b border-border bg-muted/50">
          <Th>From</Th>
          <Th>Rating</Th>
          <Th>Category</Th>
          <Th>Message</Th>
          <Th>Date</Th>
        </tr>
      </thead>
      <tbody>
        {filtered.length === 0 ? (
          <tr>
            <td colSpan={5} className="px-3 py-8 text-center text-muted-foreground">
              No feedback match that search.
            </td>
          </tr>
        ) : (
          filtered.map((f) => (
            <tr key={f.id} className="border-b border-border last:border-0 align-top">
              <Td>{f.authorName || f.email || "Anonymous"}</Td>
              <Td>{f.rating ? `${f.rating}/5` : "—"}</Td>
              <Td>{f.category ? CATEGORY_LABEL[f.category] ?? f.category : "—"}</Td>
              <td className="max-w-xs min-w-48 px-3 py-2 whitespace-pre-wrap">{f.message}</td>
              <Td>{formatDateIST(f.createdAt)}</Td>
            </tr>
          ))
        )}
      </tbody>
    </TableShell>
  );
}
