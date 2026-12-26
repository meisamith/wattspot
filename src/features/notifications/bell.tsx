"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { formatRelativeTime } from "@/lib/datetime";
import {
  getRecentNotificationsAction,
  getUnreadNotificationCountAction,
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "./actions";
import type { NotificationRow } from "@/types/database";

const POLL_INTERVAL_MS = 45_000;

export function NotificationsBell({ initialUnreadCount }: { initialUnreadCount: number }) {
  const router = useRouter();
  const [unreadCount, setUnreadCount] = useState(initialUnreadCount);
  const [notifications, setNotifications] = useState<NotificationRow[] | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const interval = setInterval(async () => {
      setUnreadCount(await getUnreadNotificationCountAction());
    }, POLL_INTERVAL_MS);
    return () => clearInterval(interval);
  }, []);

  async function handleOpenChange(open: boolean) {
    if (!open) return;
    setLoading(true);
    setNotifications(await getRecentNotificationsAction());
    setLoading(false);
  }

  async function handleItemClick(notification: NotificationRow) {
    if (!notification.read) {
      await markNotificationReadAction(notification.id);
      setUnreadCount((c) => Math.max(0, c - 1));
      setNotifications((list) =>
        list ? list.map((n) => (n.id === notification.id ? { ...n, read: true } : n)) : list,
      );
    }
    if (notification.link) router.push(notification.link);
  }

  async function handleMarkAllRead() {
    await markAllNotificationsReadAction();
    setUnreadCount(0);
    setNotifications((list) => (list ? list.map((n) => ({ ...n, read: true })) : list));
  }

  return (
    <DropdownMenu onOpenChange={handleOpenChange}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ""}`}
          className="relative"
        >
          <Bell className="size-4" />
          {unreadCount > 0 ? (
            <span
              className="absolute top-1.5 right-1.5 flex size-2 rounded-full bg-destructive"
              aria-hidden="true"
            />
          ) : null}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <div className="flex items-center justify-between px-1.5 py-1">
          <DropdownMenuLabel className="p-0 text-sm font-medium text-foreground">
            Notifications
          </DropdownMenuLabel>
          {unreadCount > 0 ? (
            <button
              type="button"
              onClick={handleMarkAllRead}
              className="text-xs font-medium text-primary hover:underline"
            >
              Mark all read
            </button>
          ) : null}
        </div>
        <DropdownMenuSeparator />
        {loading ? (
          <p className="px-2 py-4 text-center text-sm text-muted-foreground">Loading…</p>
        ) : !notifications || notifications.length === 0 ? (
          <p className="px-2 py-4 text-center text-sm text-muted-foreground">No notifications yet</p>
        ) : (
          <div className="max-h-80 overflow-y-auto">
            {notifications.map((n) => (
              <DropdownMenuItem
                key={n.id}
                onSelect={() => handleItemClick(n)}
                className={cn(
                  "flex-col items-start gap-0.5 py-2 whitespace-normal",
                  !n.read && "bg-primary/5",
                )}
              >
                <div className="flex w-full items-center gap-1.5">
                  {!n.read ? (
                    <span className="size-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />
                  ) : null}
                  <span className="font-medium text-foreground">{n.title}</span>
                </div>
                {n.body ? <span className="text-xs text-muted-foreground">{n.body}</span> : null}
                <span className="text-xs text-muted-foreground">{formatRelativeTime(n.created_at)}</span>
              </DropdownMenuItem>
            ))}
          </div>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
