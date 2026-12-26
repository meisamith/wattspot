import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/theme/theme-provider";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { OfflineBanner } from "@/components/shared/offline-banner";
import { ServiceWorkerRegister } from "@/components/shared/sw-register";
import { FeedbackButton } from "@/features/feedback/feedback-button";
import { PostBookingFeedbackPrompt } from "@/features/feedback/post-booking-prompt";
import { createClient } from "@/lib/supabase/server";
import { getSiteUrl } from "@/lib/site-url";

// Body/UI text — variable font, used at 400-600.
const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
});

// Headings/display text — variable font, used at 600-800.
const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-display",
  subsets: ["latin"],
});

const siteUrl = getSiteUrl();
const defaultTitle = "WattSpot — EV charging & parking, shared";
const defaultDescription =
  "Find and book idle parking spots and EV chargers near you in Mysuru and Bengaluru, or list your own and earn.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: defaultTitle,
    template: "%s | WattSpot",
  },
  description: defaultDescription,
  openGraph: {
    type: "website",
    siteName: "WattSpot",
    title: defaultTitle,
    description: defaultDescription,
    url: siteUrl,
  },
  twitter: {
    card: "summary_large_image",
    title: defaultTitle,
    description: defaultDescription,
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafafa" },
    { media: "(prefers-color-scheme: dark)", color: "#09090b" },
  ],
};

async function getShowPostBookingPrompt(): Promise<boolean> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return false;

  const { data: profile } = await supabase
    .from("profiles")
    .select("post_booking_feedback_seen")
    .eq("id", user.id)
    .single();
  if (!profile || profile.post_booking_feedback_seen) return false;

  const { count } = await supabase
    .from("bookings")
    .select("*", { count: "exact", head: true })
    .eq("driver_id", user.id)
    .eq("status", "completed");

  return (count ?? 0) > 0;
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const showPostBookingPrompt = await getShowPostBookingPrompt();

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${plusJakartaSans.variable}`}
    >
      {/* Resource hints for the map/geocoding and data hosts hit on nearly
          every page — Next.js hoists these into <head> automatically. */}
      {supabaseUrl ? <link rel="preconnect" href={supabaseUrl} /> : null}
      <link rel="preconnect" href="https://a.tile.openstreetmap.org" />
      <link rel="preconnect" href="https://b.tile.openstreetmap.org" />
      <link rel="preconnect" href="https://c.tile.openstreetmap.org" />
      <body className="flex min-h-svh flex-col font-sans antialiased">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <TooltipProvider delayDuration={200}>
            <a
              href="#main-content"
              className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
            >
              Skip to main content
            </a>
            <Navbar />
            <OfflineBanner />
            <main id="main-content" className="flex-1">
              {children}
            </main>
            <Footer />
            <FeedbackButton />
            <PostBookingFeedbackPrompt show={showPostBookingPrompt} />
            <Toaster position="top-center" />
            <ServiceWorkerRegister />
          </TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
