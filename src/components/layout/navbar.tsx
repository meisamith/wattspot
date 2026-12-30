import { Logo } from "@/components/brand/logo";
import { NavSearchExpand } from "@/components/layout/nav-search";
import { createClient } from "@/lib/supabase/server";
import { NavbarAuthArea, type NavUser } from "@/components/layout/navbar-auth-area";

const navLinks = [
  { href: "/explore", label: "Explore" },
  { href: "/host/new", label: "List your spot" },
  { href: "/about#earn", label: "Earn as a host" },
  { href: "/about", label: "About" },
];

export async function Navbar() {
  const supabase = await createClient();
  const {
    data: { user: authUser },
  } = await supabase.auth.getUser();

  let navUser: NavUser = null;
  let unreadCount = 0;

  if (authUser) {
    const [{ data: profile }, { count }] = await Promise.all([
      supabase.from("profiles").select("full_name, avatar_url").eq("id", authUser.id).single(),
      supabase
        .from("notifications")
        .select("*", { count: "exact", head: true })
        .eq("user_id", authUser.id)
        .eq("read", false),
    ]);

    navUser = {
      email: authUser.email ?? "",
      fullName: profile?.full_name ?? null,
      avatarUrl: profile?.avatar_url ?? null,
    };
    unreadCount = count ?? 0;
  }

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-sm">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Logo />

        <div className="flex items-center gap-1">
          <NavSearchExpand navLinks={navLinks} />
          <NavbarAuthArea navLinks={navLinks} user={navUser} unreadCount={unreadCount} />
        </div>
      </div>
    </header>
  );
}
