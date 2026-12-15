import { Link, Outlet } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Heart, Home, IdCard, MapPin, ShieldCheck, UserRound } from "lucide-react";
import { profileQuery } from "@/lib/queries";
import { Logo } from "./stash-ui";

const navItems = [
  { to: "/home" as const, label: "Home", icon: Home },
  { to: "/favourites" as const, label: "Favourites", icon: Heart },
  { to: "/cards" as const, label: "My Cards", icon: IdCard },
  { to: "/profile" as const, label: "Profile", icon: UserRound },
];

export function AppShell() {
  const { data: profile } = useSuspenseQuery(profileQuery());
  return (
    <div className="min-h-screen bg-background">
      <a
        href="#main-content"
        className="fixed left-4 top-3 z-[60] -translate-y-20 rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground focus:translate-y-0"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-40 border-b border-border/80 bg-background/95 backdrop-blur-md">
        <div className="app-container flex h-[76px] items-center justify-between gap-5">
          <Link to="/home" aria-label="Stash home">
            <Logo />
          </Link>
          <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
            {navItems.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                activeOptions={{ exact: item.to === "/home" }}
                activeProps={{ className: "bg-lavender text-primary" }}
                inactiveProps={{
                  className: "text-muted-foreground hover:bg-lavender/60 hover:text-primary",
                }}
                className="rounded-full px-4 py-2.5 text-sm font-bold transition"
              >
                {item.label}
              </Link>
            ))}
            {profile.isAdmin && (
              <Link
                to="/admin"
                activeProps={{ className: "bg-peach text-primary" }}
                className="ml-2 inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-bold text-coral-dark"
              >
                <ShieldCheck className="size-4" /> Admin
              </Link>
            )}
          </nav>
          <div className="hidden items-center gap-1.5 text-xs font-bold text-muted-foreground sm:flex">
            <MapPin className="size-4 text-coral-dark" /> Halifax, NS
          </div>
          {profile.isAdmin && (
            <Link
              to="/admin"
              className="grid size-10 place-items-center rounded-full bg-peach text-coral-dark md:hidden"
              aria-label="Admin dashboard"
            >
              <ShieldCheck className="size-5" />
            </Link>
          )}
        </div>
      </header>
      <main id="main-content" className="app-container pb-28 pt-7 md:pb-14 md:pt-10">
        <Outlet />
      </main>
      <nav
        className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-card/95 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur-lg md:hidden"
        aria-label="Mobile navigation"
      >
        <div className="mx-auto grid max-w-md grid-cols-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                activeOptions={{ exact: item.to === "/home" }}
                activeProps={{ className: "text-coral-dark" }}
                inactiveProps={{ className: "text-muted-foreground" }}
                className="flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl text-[10px] font-bold transition"
              >
                <Icon className="size-5" strokeWidth={2.25} aria-hidden="true" />
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
