import { useMemo, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import {
  IdCard,
  LocateFixed,
  MapPin,
  Navigation,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import { z } from "zod";
import { discountsQuery, profileQuery } from "@/lib/queries";
import {
  AREAS,
  distanceKm,
  filterDiscounts,
  isNewThisWeek,
  type Coordinates,
} from "@/lib/discount-utils";
import { CATEGORIES } from "@/lib/stash.types";
import { DiscountCard } from "@/components/discount-card";
import {
  Badge,
  Button,
  EmptyState,
  Input,
  PageHeading,
  SampleNotice,
  Select,
} from "@/components/stash-ui";

const searchSchema = z.object({
  q: z.string().max(100).optional().catch(undefined),
  category: z.string().optional().catch(undefined),
  sort: z.enum(["recommended", "distance"]).optional().catch("recommended"),
  newOnly: z.boolean().optional().catch(undefined),
  area: z.string().optional().catch(undefined),
});

export const Route = createFileRoute("/_authenticated/home")({
  validateSearch: searchSchema,
  loader: ({ context }) => context.queryClient.ensureQueryData(discountsQuery()),
  head: () => ({
    meta: [
      { title: "Your discounts — Stash" },
      {
        name: "description",
        content: "Search student discounts around Halifax matched to the cards you own.",
      },
      { property: "og:title", content: "Your discounts — Stash" },
      { property: "og:description", content: "Every Halifax student discount your cards unlock." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  errorComponent: ({ error }) => (
    <div role="alert" className="rounded-2xl bg-peach p-6 text-primary">
      We couldn’t load your discounts.{" "}
      {error instanceof Error ? error.message : "Please try again."}
    </div>
  ),
  notFoundComponent: () => <div>No discounts found.</div>,
  component: HomePage,
});

function HomePage() {
  const { data } = useSuspenseQuery(discountsQuery());
  const { data: profile } = useSuspenseQuery(profileQuery());
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/home" });
  const [origin, setOrigin] = useState<Coordinates>();
  const [locationState, setLocationState] = useState<"idle" | "loading" | "ready" | "denied">(
    "idle",
  );

  const discounts = useMemo(
    () =>
      filterDiscounts(data.discounts, {
        query: search.q,
        category: search.category,
        ownedCardIds: data.ownedCardIds,
        newOnly: search.newOnly,
        sort: search.sort,
        origin,
      }),
    [
      data.discounts,
      data.ownedCardIds,
      search.q,
      search.category,
      search.newOnly,
      search.sort,
      origin,
    ],
  );
  const ownedCount = data.discounts.filter((discount) =>
    data.ownedCardIds.includes(discount.card_id),
  ).length;

  function update(values: Record<string, string | boolean | undefined>) {
    navigate({ search: (previous) => ({ ...previous, ...values }), replace: true });
  }

  function nearMe() {
    if (search.sort === "distance") {
      update({ sort: "recommended" });
      return;
    }
    update({ sort: "distance" });
    if (origin) return;
    if (!navigator.geolocation) {
      setLocationState("denied");
      return;
    }
    setLocationState("loading");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setOrigin({ lat: position.coords.latitude, lng: position.coords.longitude });
        setLocationState("ready");
      },
      () => setLocationState("denied"),
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 },
    );
  }

  function chooseArea(area: string) {
    update({ area: area || undefined, sort: area ? "distance" : "recommended" });
    const coordinates = AREAS[area];
    if (coordinates) {
      setOrigin(coordinates);
      setLocationState("ready");
    } else {
      setOrigin(AREAS["Downtown Halifax"]);
      setLocationState("denied");
    }
  }

  return (
    <div className="animate-rise">
      <section className="relative mb-7 overflow-hidden rounded-[30px] bg-primary px-6 py-8 text-primary-foreground sm:px-9 sm:py-10">
        <div
          className="absolute -right-12 -top-20 size-56 rounded-full border-[38px] border-primary-foreground/5"
          aria-hidden="true"
        />
        <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-accent">
              Your wallet, unlocked
            </p>
            <h1 className="mt-3 font-display text-3xl font-extrabold tracking-[-0.045em] sm:text-4xl">
              {profile.displayName ? `Hey ${profile.displayName},` : "Hey, student."}
              <br />
              {ownedCount} ways to save.
            </h1>
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-primary-foreground/70">
              Only deals that match your cards, all across Halifax and Dartmouth.
            </p>
          </div>
          <Link to="/cards">
            <Button variant="accent">
              <IdCard className="size-4" /> Manage my cards
            </Button>
          </Link>
        </div>
      </section>

      <SampleNotice />

      <div className="mb-5 flex flex-col gap-3 sm:flex-row">
        <label className="relative flex-1">
          <span className="sr-only">Search by business name</span>
          <Search
            className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            value={search.q ?? ""}
            onChange={(event) => update({ q: event.target.value || undefined })}
            placeholder="Search a business…"
            className="pl-12 pr-11"
          />
          {search.q && (
            <button
              type="button"
              onClick={() => update({ q: undefined })}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 grid size-8 -translate-y-1/2 cursor-pointer place-items-center rounded-full text-muted-foreground hover:bg-lavender"
            >
              <X className="size-4" />
            </button>
          )}
        </label>
        <Button
          variant={search.sort === "distance" ? "primary" : "secondary"}
          onClick={nearMe}
          busy={locationState === "loading"}
          className="sm:min-w-32"
        >
          <LocateFixed className="size-4" /> Near me
        </Button>
      </div>

      {search.sort === "distance" && (
        <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 sm:flex-row sm:items-center">
          <div className="flex flex-1 items-start gap-2 text-sm text-muted-foreground">
            <Navigation className="mt-0.5 size-4 shrink-0 text-coral-dark" />
            <span>
              {locationState === "ready"
                ? "Sorting from your selected location. Your location is never stored."
                : locationState === "denied"
                  ? "Location access is off or the area isn’t recognized. Choose a nearby area instead."
                  : "Choose an area to sort by distance."}
            </span>
          </div>
          <Select
            value={search.area ?? ""}
            onChange={(event) => chooseArea(event.target.value)}
            className="sm:max-w-56"
            aria-label="Choose an area"
          >
            <option value="">Choose an area</option>
            {Object.keys(AREAS).map((area) => (
              <option key={area} value={area}>
                {area}
              </option>
            ))}
          </Select>
        </div>
      )}

      <div
        className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 pb-2 sm:mx-0 sm:flex-wrap sm:px-0"
        aria-label="Filter by category"
      >
        {["All", ...CATEGORIES].map((category) => {
          const active = (search.category ?? "All") === category;
          return (
            <button
              key={category}
              type="button"
              aria-pressed={active}
              onClick={() => update({ category: category === "All" ? undefined : category })}
              className={`min-h-10 shrink-0 cursor-pointer rounded-full border px-4 text-sm font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground hover:border-primary/30 hover:text-primary"}`}
            >
              {category}
            </button>
          );
        })}
        <button
          type="button"
          aria-pressed={search.newOnly ?? false}
          onClick={() => update({ newOnly: search.newOnly ? undefined : true })}
          className={`inline-flex min-h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-4 text-sm font-bold ${search.newOnly ? "border-coral-dark bg-peach text-primary" : "border-border bg-card text-muted-foreground"}`}
        >
          <Sparkles className="size-4" /> New this week
        </button>
      </div>

      <div className="mb-4 mt-4 flex items-center justify-between">
        <p className="text-sm font-semibold text-muted-foreground">
          <span className="font-bold text-foreground">{discounts.length}</span>{" "}
          {discounts.length === 1 ? "discount" : "discounts"}
        </p>
        {(search.q || search.category || search.newOnly) && (
          <button
            className="cursor-pointer text-xs font-bold text-coral-dark underline underline-offset-4"
            onClick={() => navigate({ search: {}, replace: true })}
          >
            Clear filters
          </button>
        )}
      </div>

      {data.ownedCardIds.length === 0 ? (
        <EmptyState
          icon={<IdCard className="size-7" />}
          title="Start with your student cards"
          description="Choose the cards you already own and we’ll match you with every discount you can use."
          action={
            <Link to="/cards">
              <Button variant="accent">Choose my cards</Button>
            </Link>
          }
        />
      ) : discounts.length === 0 ? (
        <EmptyState
          icon={<SlidersHorizontal className="size-7" />}
          title="No exact matches"
          description="Try a different business name or clear your filters to see more of your discounts."
          action={
            <Button variant="secondary" onClick={() => navigate({ search: {}, replace: true })}>
              Clear all filters
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {discounts.map((discount) => (
            <DiscountCard
              key={discount.id}
              discount={discount}
              isFavourite={data.favouriteIds.includes(discount.id)}
              isNew={isNewThisWeek(discount)}
              distance={origin ? distanceKm(origin, discount) : undefined}
            />
          ))}
        </div>
      )}
      <p className="mt-8 flex items-center justify-center gap-1.5 text-center text-xs text-muted-foreground">
        <MapPin className="size-3.5" /> Distance is approximate. Check business details before your
        visit.
      </p>
    </div>
  );
}
