"use client";

import { Home, Map, Trophy } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import React from "react";

function NavLink({
  href,
  active,
  onClick,
  children,
}: {
  href: string;
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className={`flex flex-col items-center justify-center w-full py-1 ${
        active ? "white-action" : "text-secondary"
        // active ? "text-action" : "text-secondary"
      }`}
    >
      {children}
    </Link>
  );
}

/** `onNavigate` also runs for the page that is already open. */
export const Navigation = ({ onNavigate }: { onNavigate: () => void }) => {
  const pathname = usePathname();

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 bg-background-secondary shadow-[0_-2px_8px_rgba(0,0,0,0.2)] z-40"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="flex justify-around items-center h-16">
        <NavLink href="/" active={pathname === "/"} onClick={onNavigate}>
          <Home className="h-6 w-6" />
          <span>Home</span>
        </NavLink>

        <NavLink href="/karte" active={pathname === "/karte"} onClick={onNavigate}>
          <Map className="h-6 w-6" />
          <span>Karte</span>
        </NavLink>

        <NavLink href="/rangliste" active={pathname === "/rangliste"} onClick={onNavigate}>
          <Trophy />
          <span>Rangliste</span>
        </NavLink>
      </div>
    </nav>
  );
};
