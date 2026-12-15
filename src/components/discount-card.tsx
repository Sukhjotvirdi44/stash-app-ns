import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowUpRight, Heart, MapPin, Sparkles } from "lucide-react";
import { toast } from "sonner";
import type { Discount } from "@/lib/stash.types";
import { toggleFavourite } from "@/lib/stash.functions";
import { formatDistance } from "@/lib/discount-utils";
import { Badge } from "./stash-ui";
import { cn } from "@/lib/utils";

export function DiscountCard({
  discount,
  isFavourite,
  isNew,
  distance,
  onFavouriteChange,
}: {
  discount: Discount;
  isFavourite: boolean;
  isNew: boolean;
  distance?: number | undefined;
  onFavouriteChange?: (() => void) | undefined;
}) {
  const queryClient = useQueryClient();
  const [favourite, setFavourite] = useState(isFavourite);
  const mutation = useMutation({
    mutationFn: (next: boolean) =>
      toggleFavourite({ data: { discountId: discount.id, favourite: next } }),
    onMutate: (next) => setFavourite(next),
    onError: (_error, next) => {
      setFavourite(!next);
      toast.error("Couldn’t update favourites. Please try again.");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["discounts"] });
      queryClient.invalidateQueries({ queryKey: ["discount", discount.id] });
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      onFavouriteChange?.();
    },
  });

  return (
    <article className="group relative overflow-hidden rounded-[24px] border border-border bg-card transition duration-200 hover:-translate-y-0.5 hover:border-primary/25 hover:shadow-[0_16px_40px_-24px_var(--color-primary)]">
      <Link
        to="/discounts/$discountId"
        params={{ discountId: discount.id }}
        className="block p-5 pr-14 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:p-6 sm:pr-16"
      >
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <Badge tone="coral">{discount.category}</Badge>
          {isNew && (
            <Badge tone="green">
              <Sparkles className="size-3" aria-hidden="true" /> New this week
            </Badge>
          )}
          {discount.sample_data && <Badge tone="neutral">Sample</Badge>}
        </div>
        <div className="flex items-start gap-3">
          <div>
            <h2 className="font-display text-lg font-bold tracking-[-0.025em] text-primary group-hover:text-purple-light">
              {discount.business_name}
            </h2>
            <p className="mt-1.5 text-[17px] font-bold leading-snug text-coral-dark">
              {discount.discount_text}
            </p>
          </div>
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-semibold text-muted-foreground">
          <span className="rounded-lg bg-lavender px-2.5 py-1.5 text-primary">
            {discount.card_name}
          </span>
          <span className="inline-flex items-center gap-1">
            <MapPin className="size-3.5" aria-hidden="true" />
            {distance === undefined
              ? discount.address.split(",").slice(-2, -1)[0]?.trim() || "Halifax area"
              : formatDistance(distance)}
          </span>
          <ArrowUpRight
            className="ml-auto hidden size-4 text-primary transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 sm:block"
            aria-hidden="true"
          />
        </div>
      </Link>
      <button
        type="button"
        aria-label={
          favourite
            ? `Remove ${discount.business_name} from favourites`
            : `Save ${discount.business_name} to favourites`
        }
        aria-pressed={favourite}
        disabled={mutation.isPending}
        onClick={() => mutation.mutate(!favourite)}
        className="absolute right-4 top-4 grid size-10 cursor-pointer place-items-center rounded-full bg-lavender text-primary transition hover:bg-peach focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
      >
        <Heart
          className={cn("size-5", favourite && "fill-coral-dark text-coral-dark")}
          aria-hidden="true"
        />
      </button>
    </article>
  );
}
