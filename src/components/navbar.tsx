"use client";

import { apiFetch } from "@/lib/api-client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";

const guestLinks = [
  { href: "/explore", label: "Explore" },
  { href: "/about", label: "About" },
  { href: "/signup", label: "Sign Up" },
];

const authedLinks = [
  { href: "/home", label: "Home" },
  { href: "/explore", label: "Explore" },
  { href: "/team-finder", label: "Team Finder" },
  { href: "/ideas", label: "Idea Board" },
  { href: "/projects", label: "Projects" },
  { href: "/calendar", label: "Calendar" },
  { href: "/profile", label: "Profile" },
];

export function Navbar({
  signedIn,
  userName,
  showAdmin = false,
}: {
  signedIn: boolean;
  userName?: string | null;
  showAdmin?: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const links = signedIn
    ? [
        ...authedLinks,
        ...(showAdmin ? [{ href: "/admin/events", label: "Pending Events" }] : []),
      ]
    : guestLinks;

  async function logout() {
    await apiFetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-40 bg-nav text-white shadow-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link href={signedIn ? "/home" : "/"} className="font-display text-lg font-semibold tracking-tight">
          Bear Hacks
        </Link>

        <nav className="hidden items-center gap-5 text-sm md:flex">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "transition-opacity hover:opacity-100",
                pathname === link.href || pathname.startsWith(`${link.href}/`)
                  ? "opacity-100 font-medium"
                  : "opacity-80",
              )}
            >
              {link.label}
            </Link>
          ))}
          {signedIn ? (
            <button
              type="button"
              onClick={logout}
              className="rounded-full bg-white/10 px-3 py-1 text-xs hover:bg-white/20"
            >
              Sign out{userName ? ` · ${userName.split(" ")[0]}` : ""}
            </button>
          ) : (
            <Link href="/login" className="opacity-80 hover:opacity-100">
              Log in
            </Link>
          )}
        </nav>

        <button
          type="button"
          className="rounded-md p-2 md:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle menu"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open ? (
        <div className="border-t border-white/10 px-4 py-3 md:hidden">
          <div className="flex flex-col gap-3 text-sm">
            {links.map((link) => (
              <Link key={link.href} href={link.href} onClick={() => setOpen(false)}>
                {link.label}
              </Link>
            ))}
            {signedIn ? (
              <button type="button" onClick={logout} className="text-left">
                Sign out
              </button>
            ) : (
              <Link href="/login" onClick={() => setOpen(false)}>
                Log in
              </Link>
            )}
          </div>
        </div>
      ) : null}
    </header>
  );
}
