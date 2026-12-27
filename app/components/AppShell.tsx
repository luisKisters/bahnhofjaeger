"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import SearchInput from "@/app/components/SearchInput";
import { Navigation } from "@/app/components/Navigation";
import InitializationScreen from "@/app/components/InitializationScreen";
import { CollectionProvider } from "@/app/lib/CollectionContext";
import { readOnboarded } from "@/app/lib/onboarding";

// Pages that render without the app chrome (search bar, bottom nav).
const BARE_ROUTES = ["/start"];
// Pages reachable before the user has seen the landing page.
const PUBLIC_ROUTES = ["/start", "/privacy"];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const isPublic = PUBLIC_ROUTES.includes(pathname);
  // null = not yet known (avoids flashing the app before redirecting)
  const [onboarded, setOnboarded] = useState<boolean | null>(null);

  // The results cover the page, so they close when another page opens.
  const [query, setQuery] = useState("");
  useEffect(() => setQuery(""), [pathname]);

  useEffect(() => {
    const done = readOnboarded();
    setOnboarded(done);
    if (!done && !isPublic) router.replace("/start");
  }, [pathname, isPublic, router]);

  if (BARE_ROUTES.includes(pathname)) return <>{children}</>;
  if (!isPublic && !onboarded) {
    return <div className="min-h-screen bg-background" />;
  }

  return (
    <div className="md:flex md:h-screen md:items-center md:justify-center md:gap-16 bg-background">
      <aside className="hidden lg:flex flex-col max-w-xs gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icons/icon.svg" alt="" className="h-16 w-16 rounded-2xl" />
        <h1 className="text-3xl font-bold text-white">Bahnhofjäger</h1>
        <p className="text-secondary">
          Bahnhofjäger ist fürs Handy gemacht. Öffne{" "}
          <span className="text-white">bahnhofjaeger.vercel.app</span> auf deinem
          Smartphone und installiere die App.
        </p>
        <Link href="/start" className="text-action hover:underline">
          Mehr erfahren →
        </Link>
      </aside>
      {/* On md+ the app lives in a phone-width column. The transform makes
          position:fixed children (nav, bottom sheet) relative to this column. */}
      <div
        className="flex flex-col min-h-screen bg-background md:min-h-0 md:h-screen md:w-[430px] md:overflow-y-auto md:[transform:translateZ(0)] md:border-x md:border-white/10"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <CollectionProvider>
          <SearchInput query={query} onQueryChange={setQuery} />
          <main className="flex-1 w-full h-full relative">
            {isPublic ? (
              children
            ) : (
              <InitializationScreen>{children}</InitializationScreen>
            )}
          </main>
          <Navigation onNavigate={() => setQuery("")} />
        </CollectionProvider>
      </div>
    </div>
  );
}
