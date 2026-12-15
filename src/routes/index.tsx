import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BadgeCheck,
  Check,
  Heart,
  MapPin,
  Search,
  Sparkles,
  Ticket,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Badge, Button, Logo } from "@/components/stash-ui";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Stash — Your student cards, finally worth it" },
      {
        name: "description",
        content:
          "Discover student discounts around Halifax and Dartmouth matched to SPC, ISIC, NSCC Student ID, Prime Student and UNiDAYS.",
      },
      { property: "og:title", content: "Stash — Your student cards, finally worth it" },
      {
        property: "og:description",
        content: "Every student discount you can use, matched to the cards in your wallet.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LandingPage,
});

function LandingPage() {
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSignedIn(Boolean(data.session)));
  }, []);
  return (
    <div className="min-h-screen overflow-hidden bg-background">
      <header className="app-container flex h-20 items-center justify-between">
        <Logo />
        <div className="flex items-center gap-2">
          {signedIn ? (
            <Link to="/home">
              <Button>
                Open Stash <ArrowRight className="size-4" />
              </Button>
            </Link>
          ) : (
            <>
              <Link to="/auth" search={{ mode: "signin" }} className="hidden sm:block">
                <Button variant="ghost">Log in</Button>
              </Link>
              <Link to="/auth" search={{ mode: "signup" }}>
                <Button variant="accent">
                  Get started <ArrowRight className="size-4" />
                </Button>
              </Link>
            </>
          )}
        </div>
      </header>

      <main>
        <section className="app-container grid items-center gap-14 pb-20 pt-12 lg:grid-cols-[1.05fr_0.95fr] lg:pb-28 lg:pt-20">
          <div className="animate-rise">
            <Badge tone="coral" className="mb-6 px-3 py-1.5">
              <MapPin className="size-3.5" /> Made for Halifax students
            </Badge>
            <h1 className="max-w-2xl text-balance font-display text-[clamp(2.65rem,6vw,5rem)] font-extrabold leading-[1.03] tracking-[-0.065em] text-primary">
              You paid for the student card.{" "}
              <span className="text-coral-dark">Now actually use it.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
              Stash finds every local discount you can use with the cards already in your wallet. No
              digging. No guessing. Just more left for you.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              {signedIn ? (
                <Link to="/home">
                  <Button variant="accent" size="lg" className="w-full sm:w-auto">
                    Find my discounts <ArrowRight className="size-5" />
                  </Button>
                </Link>
              ) : (
                <Link to="/auth" search={{ mode: "signup" }}>
                  <Button variant="accent" size="lg" className="w-full sm:w-auto">
                    Find my discounts <ArrowRight className="size-5" />
                  </Button>
                </Link>
              )}
              {signedIn ? (
                <Link to="/cards">
                  <Button variant="secondary" size="lg" className="w-full sm:w-auto">
                    Manage my cards
                  </Button>
                </Link>
              ) : (
                <Link to="/auth" search={{ mode: "signin" }}>
                  <Button variant="secondary" size="lg" className="w-full sm:w-auto">
                    I already have an account
                  </Button>
                </Link>
              )}
            </div>
            <div className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-primary">
              <span className="inline-flex items-center gap-1.5">
                <Check className="size-4 text-coral-dark" /> Free to use
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="size-4 text-coral-dark" /> No location history
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="size-4 text-coral-dark" /> Only matching deals
              </span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[500px] lg:mx-0">
            <div
              className="absolute -right-16 -top-14 size-56 rounded-full bg-peach"
              aria-hidden="true"
            />
            <div
              className="absolute -bottom-12 -left-12 size-48 rounded-full bg-lavender"
              aria-hidden="true"
            />
            <div className="relative rotate-[2deg] rounded-[36px] bg-primary p-5 shadow-[0_30px_80px_-32px_var(--color-primary)] sm:p-7">
              <div className="flex items-center justify-between text-primary-foreground">
                <div>
                  <p className="text-xs font-semibold text-primary-foreground/65">
                    Good afternoon, Alex
                  </p>
                  <p className="mt-1 font-display text-xl font-bold">Your discounts</p>
                </div>
                <span className="grid size-11 place-items-center rounded-2xl bg-primary-foreground/10">
                  <Ticket className="size-5 text-accent" />
                </span>
              </div>
              <div className="my-5 flex gap-2 overflow-hidden">
                <span className="rounded-full bg-accent px-3 py-1.5 text-xs font-bold text-accent-foreground">
                  All deals
                </span>
                <span className="rounded-full bg-primary-foreground/10 px-3 py-1.5 text-xs font-semibold text-primary-foreground/75">
                  Food
                </span>
                <span className="rounded-full bg-primary-foreground/10 px-3 py-1.5 text-xs font-semibold text-primary-foreground/75">
                  Clothing
                </span>
              </div>
              <div className="space-y-3">
                <div className="rounded-[22px] bg-card p-5 text-card-foreground shadow-lg">
                  <div className="flex items-start justify-between">
                    <Badge tone="green">
                      <Sparkles className="size-3" /> 0.4 km away
                    </Badge>
                    <Heart className="size-5 fill-coral-dark text-coral-dark" />
                  </div>
                  <p className="mt-5 font-display text-lg font-bold text-primary">
                    The Wooden Monkey
                  </p>
                  <p className="mt-1 font-bold text-coral-dark">15% off your food bill</p>
                  <p className="mt-4 text-xs font-semibold text-muted-foreground">
                    NSCC Student ID · Food
                  </p>
                </div>
                <div className="rounded-[22px] bg-card p-5 text-card-foreground shadow-lg">
                  <Badge tone="coral">SPC</Badge>
                  <p className="mt-4 font-display text-lg font-bold text-primary">
                    Biscuit General Store
                  </p>
                  <p className="mt-1 font-bold text-coral-dark">10% off regular-priced clothing</p>
                  <p className="mt-4 text-xs font-semibold text-muted-foreground">
                    0.8 km away · Clothing
                  </p>
                </div>
              </div>
            </div>
            <div className="absolute -bottom-7 -right-2 -rotate-3 rounded-2xl border border-border bg-card px-5 py-4 shadow-xl sm:-right-7">
              <p className="text-xs font-bold text-muted-foreground">Your cards, working harder</p>
              <p className="mt-1 font-display text-2xl font-extrabold text-primary">
                5 <span className="text-sm font-bold text-coral-dark">connected</span>
              </p>
            </div>
          </div>
        </section>

        <section className="border-y border-border bg-card">
          <div className="app-container py-20 sm:py-24">
            <div className="max-w-xl">
              <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-coral-dark">
                Less hunting. More saving.
              </p>
              <h2 className="mt-3 font-display text-3xl font-extrabold tracking-[-0.045em] text-primary sm:text-4xl">
                Your wallet already has the answers.
              </h2>
            </div>
            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {[
                {
                  icon: BadgeCheck,
                  step: "01",
                  title: "Pick your cards",
                  text: "SPC, ISIC, NSCC Student ID, Prime Student, UNiDAYS — select what you own.",
                },
                {
                  icon: Search,
                  step: "02",
                  title: "Find your savings",
                  text: "Search a business, browse a category, or sort discounts by what’s closest.",
                },
                {
                  icon: Heart,
                  step: "03",
                  title: "Keep the good ones",
                  text: "Save favourites and report outdated offers so the next student knows.",
                },
              ].map((item) => (
                <div key={item.step} className="rounded-[26px] bg-lavender p-7">
                  <div className="flex items-center justify-between">
                    <span className="grid size-12 place-items-center rounded-2xl bg-card text-primary">
                      <item.icon className="size-5" />
                    </span>
                    <span className="font-display text-sm font-bold text-coral-dark">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="mt-7 font-display text-xl font-bold text-primary">{item.title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{item.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
        <section className="app-container py-16 text-center sm:py-20">
          <h2 className="text-balance font-display text-3xl font-extrabold tracking-[-0.045em] text-primary sm:text-4xl">
            Your next discount is closer than you think.
          </h2>
          <Link to="/auth" search={{ mode: "signup" }} className="mt-7 inline-block">
            <Button variant="accent" size="lg">
              Start saving <ArrowRight className="size-5" />
            </Button>
          </Link>
        </section>
      </main>
      <footer className="border-t border-border">
        <div className="app-container flex flex-col items-center justify-between gap-4 py-7 text-xs text-muted-foreground sm:flex-row">
          <Logo />
          <p>Student savings across Halifax & Dartmouth. Sample catalogue preview.</p>
        </div>
      </footer>
    </div>
  );
}
