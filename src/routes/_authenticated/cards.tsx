import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { BadgeCheck, Check, CreditCard, IdCard, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { cardsQuery, profileQuery } from "@/lib/queries";
import { setUserCards } from "@/lib/stash.functions";
import { Button, PageHeading } from "@/components/stash-ui";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/cards")({
  loader: ({ context }) => context.queryClient.ensureQueryData(cardsQuery()),
  head: () => ({
    meta: [
      { title: "My Cards — Stash" },
      {
        name: "description",
        content:
          "Choose your SPC, ISIC, NSCC Student ID, Prime Student and UNiDAYS cards to personalize Stash.",
      },
      { property: "og:title", content: "My Cards — Stash" },
      { property: "og:description", content: "Tell Stash which student cards you already own." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  errorComponent: ({ error }) => (
    <div role="alert" className="rounded-2xl bg-peach p-6 text-primary">
      We couldn’t load your cards. {error instanceof Error ? error.message : "Please try again."}
    </div>
  ),
  notFoundComponent: () => <div>No cards found.</div>,
  component: CardsPage,
});

const cardColors = ["bg-peach", "bg-lavender", "bg-mint", "bg-peach", "bg-lavender"];

function CardsPage() {
  const { data } = useSuspenseQuery(cardsQuery());
  const { data: profile } = useSuspenseQuery(profileQuery());
  const [selected, setSelected] = useState<string[]>(data.ownedCardIds);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const firstSetup = profile.cardCount === 0;
  const mutation = useMutation({
    mutationFn: () => setUserCards({ data: { cardIds: selected } }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["cards"] }),
        queryClient.invalidateQueries({ queryKey: ["discounts"] }),
        queryClient.invalidateQueries({ queryKey: ["profile"] }),
      ]);
      toast.success(
        selected.length
          ? `${selected.length} student ${selected.length === 1 ? "card" : "cards"} saved.`
          : "Your card selections were cleared.",
      );
      if (firstSetup && selected.length) await navigate({ to: "/home" });
    },
    onError: (error) => toast.error(error.message),
  });

  function toggle(id: string) {
    setSelected((current) =>
      current.includes(id) ? current.filter((cardId) => cardId !== id) : [...current, id],
    );
  }

  return (
    <div className="mx-auto max-w-4xl animate-rise">
      <PageHeading
        eyebrow={firstSetup ? "Welcome to Stash" : "Your wallet"}
        title={firstSetup ? "Which cards do you have?" : "My Cards"}
        description="Pick every card you already own. We’ll only show discounts you’re eligible to use — no buying or signing up for anything new."
        action={<BadgeCheck className="hidden size-10 text-coral-dark sm:block" />}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        {data.cards.map((card, index) => {
          const checked = selected.includes(card.id);
          return (
            <label
              key={card.id}
              className={cn(
                "relative flex min-h-36 cursor-pointer gap-4 rounded-[24px] border-2 bg-card p-5 transition hover:-translate-y-0.5 hover:border-primary/30",
                checked ? "border-primary bg-lavender/60" : "border-border",
              )}
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() => toggle(card.id)}
                className="peer absolute size-1 opacity-0 focus-visible:outline-none"
              />
              <span
                className={cn(
                  "grid size-12 shrink-0 place-items-center rounded-2xl text-primary",
                  cardColors[index % cardColors.length],
                )}
              >
                <CreditCard className="size-6" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-display text-lg font-bold text-primary">
                  {card.name}
                </span>
                <span className="mt-1.5 block text-sm leading-relaxed text-muted-foreground">
                  {card.description}
                </span>
              </span>
              <span
                className={cn(
                  "grid size-6 shrink-0 place-items-center rounded-full border",
                  checked
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-input bg-card",
                )}
                aria-hidden="true"
              >
                {checked && <Check className="size-4" />}
              </span>
              <span className="pointer-events-none absolute inset-0 rounded-[22px] ring-ring peer-focus-visible:ring-3" />
            </label>
          );
        })}
      </div>
      <div className="sticky bottom-24 z-20 mt-7 flex flex-col gap-4 rounded-[24px] border border-border bg-card/95 p-4 shadow-lg backdrop-blur sm:static sm:flex-row sm:items-center sm:justify-between sm:bg-transparent sm:p-0 sm:shadow-none">
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <ShieldCheck className="size-4 text-primary" />
          <span>
            <strong className="text-foreground">{selected.length}</strong> of {data.cards.length}{" "}
            cards selected
          </span>
        </p>
        <Button
          variant="accent"
          size="lg"
          onClick={() => mutation.mutate()}
          busy={mutation.isPending}
        >
          <IdCard className="size-5" /> {firstSetup ? "Show my discounts" : "Save my cards"}
        </Button>
      </div>
    </div>
  );
}
