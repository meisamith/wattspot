"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { useTheme } from "next-themes";
import {
  Menu,
  LayoutDashboard,
  Calendar,
  BatteryCharging,
  UserRound,
  Moon,
  Sun,
  LogOut,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuCheckboxItem,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Logo } from "@/components/brand/logo";
import { cn, getInitials } from "@/lib/utils";
import { signOutAction } from "@/features/auth/actions";
import { NotificationsBell } from "@/features/notifications/bell";

export type NavUser = {
  email: string;
  fullName: string | null;
  avatarUrl: string | null;
} | null;

export function NavbarAuthArea({
  navLinks,
  user,
  unreadCount,
}: {
  navLinks: { href: string; label: string }[];
  user: NavUser;
  unreadCount: number;
}) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const { resolvedTheme, setTheme } = useTheme();

  function isActiveHref(href: string) {
    return pathname === href || pathname.startsWith(`${href}/`);
  }
  const isDark = resolvedTheme === "dark";

  async function handleLogout() {
    setOpen(false);
    await signOutAction();
    router.push("/");
    router.refresh();
  }

  const userMenuLinks = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/bookings", label: "My bookings", icon: Calendar },
    { href: "/host", label: "Host dashboard", icon: BatteryCharging },
    { href: "/profile", label: "Profile", icon: UserRound },
  ];

  return (
    <>
      <div className="hidden items-center gap-2 md:flex">
        <ThemeToggle />
        {user ? <NotificationsBell initialUnreadCount={unreadCount} /> : null}
        {user ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Open account menu"
                className="rounded-full"
              >
                <Avatar>
                  <AvatarImage src={user.avatarUrl ?? undefined} alt="" />
                  <AvatarFallback>{getInitials(user.fullName) || "?"}</AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel className="flex flex-col gap-0.5 px-2 py-1.5">
                <span className="truncate text-sm font-medium text-foreground">
                  {user.fullName || "Your account"}
                </span>
                <span className="truncate text-xs font-normal text-muted-foreground">
                  {user.email}
                </span>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              {userMenuLinks.map(({ href, label, icon: Icon }) => (
                <DropdownMenuItem key={href} asChild>
                  <Link
                    href={href}
                    aria-current={isActiveHref(href) ? "page" : undefined}
                    className={isActiveHref(href) ? "bg-muted text-foreground" : undefined}
                  >
                    <Icon />
                    {label}
                  </Link>
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
              <DropdownMenuCheckboxItem
                checked={isDark}
                onSelect={(event) => event.preventDefault()}
                onCheckedChange={(checked) => setTheme(checked ? "dark" : "light")}
              >
                {isDark ? <Moon /> : <Sun />}
                Dark mode
              </DropdownMenuCheckboxItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onSelect={handleLogout}>
                <LogOut />
                Log out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : (
          <>
            <Button variant="outline" asChild>
              <Link href="/login">Login</Link>
            </Button>
            <Button asChild>
              <Link href="/signup">Sign up</Link>
            </Button>
          </>
        )}
      </div>

      <div className="flex items-center gap-1 md:hidden">
        <ThemeToggle />
        {user ? <NotificationsBell initialUnreadCount={unreadCount} /> : null}
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="Open menu">
              <Menu className="size-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="right" className="w-full max-w-xs">
            <SheetHeader>
              <SheetTitle asChild>
                <Logo />
              </SheetTitle>
              <SheetDescription className="sr-only">Main navigation menu</SheetDescription>
            </SheetHeader>

            {user ? (
              <div className="flex items-center gap-3 px-4 pb-2">
                <Avatar size="lg">
                  <AvatarImage src={user.avatarUrl ?? undefined} alt="" />
                  <AvatarFallback>{getInitials(user.fullName) || "?"}</AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="truncate font-medium text-foreground">
                    {user.fullName || "Your account"}
                  </p>
                  <p className="truncate text-sm text-muted-foreground">{user.email}</p>
                </div>
              </div>
            ) : null}

            <nav className="flex flex-col gap-1 px-4" aria-label="Primary">
              {navLinks.map((link) => (
                <SheetClose asChild key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={isActiveHref(link.href) ? "page" : undefined}
                    className={cn(
                      "flex min-h-11 items-center rounded-md px-3 text-base font-medium hover:bg-muted",
                      isActiveHref(link.href) ? "bg-muted text-foreground" : "text-foreground",
                    )}
                  >
                    {link.label}
                  </Link>
                </SheetClose>
              ))}
              {user
                ? userMenuLinks.map(({ href, label, icon: Icon }) => (
                    <SheetClose asChild key={href}>
                      <Link
                        href={href}
                        aria-current={isActiveHref(href) ? "page" : undefined}
                        className={cn(
                          "flex min-h-11 items-center gap-2 rounded-md px-3 text-base font-medium hover:bg-muted",
                          isActiveHref(href) ? "bg-muted text-foreground" : "text-foreground",
                        )}
                      >
                        <Icon className="size-4 text-muted-foreground" aria-hidden="true" />
                        {label}
                      </Link>
                    </SheetClose>
                  ))
                : null}
            </nav>

            <div className="mt-4 flex flex-col gap-2 border-t border-border px-4 pt-4">
              {user ? (
                <Button variant="outline" size="lg" onClick={handleLogout}>
                  <LogOut />
                  Log out
                </Button>
              ) : (
                <>
                  <SheetClose asChild>
                    <Button variant="outline" size="lg" asChild>
                      <Link href="/login">Login</Link>
                    </Button>
                  </SheetClose>
                  <SheetClose asChild>
                    <Button size="lg" asChild>
                      <Link href="/signup">Sign up</Link>
                    </Button>
                  </SheetClose>
                </>
              )}
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </>
  );
}
