import { useMemo } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Heart, Search } from "lucide-react";
import { discountsQuery } from "@/lib/queries";
import { filterDiscounts, isNewThisWeek } from "@/lib/discount-utils";
import { DiscountCard } from "@/components/discount-card";
import { Button, EmptyState, PageHeading } from "@/components/stash-ui";

export const Route = createFileRoute("/_authenticated/favourites")({
  loader: ({ context }) => context.queryClient.ensureQueryData(discountsQuery()),
  head: () => ({
    meta: [
      { title: "Favourites — Stash" },
      {
        name: "description",
        content: "Your saved Halifax student discounts, ready for your next visit.",
      },
      { property: "og:title", content: "Favourites — Stash" },
      { property: "og:description", content: "Your saved student discounts in one handy list." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  errorComponent: ({ error }) => (
    <div role="alert" className="rounded-2xl bg-peach p-6 text-primary">
      We couldn’t load favourites. {error instanceof Error ? error.message : "Please try again."}
    </div>
  ),
  notFoundComponent: () => <div>No favourites found.</div>,
  component: FavouritesPage,
});

function FavouritesPage() {
  const { data } = useSuspenseQuery(discountsQuery());
  const favourites = useMemo(
    () =>
      filterDiscounts(data.discounts, {
        ownedCardIds: data.ownedCardIds,
        favouriteIds: data.favouriteIds,
        favouritesOnly: true,
      }),
    [data],
  );
  return (
    <div className="animate-rise">
      <PageHeading
        eyebrow="Saved for later"
        title="Your favourites"
        description="Your go-to coffee, clothing, tech and more — all in one place."
      />
      {favourites.length === 0 ? (
        <EmptyState
          icon={<Heart className="size-7" />}
          title="Nothing saved yet"
          description="Tap the heart on any discount to keep it handy for your next visit."
          action={
            <Link to="/home">
              <Button variant="accent">
                <Search className="size-4" /> Find discounts
              </Button>
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {favourites.map((discount) => (
            <DiscountCard
              key={discount.id}
              discount={discount}
              isFavourite
              isNew={isNewThisWeek(discount)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
