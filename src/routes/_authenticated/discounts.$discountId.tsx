import { useState } from "react";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  BadgeCheck,
  CalendarCheck,
  ExternalLink,
  Flag,
  Heart,
  MapPin,
  ShieldCheck,
  Ticket,
} from "lucide-react";
import { toast } from "sonner";
import { discountQuery } from "@/lib/queries";
import { reportDiscount, toggleFavourite } from "@/lib/stash.functions";
import { formatCheckedDate, isNewThisWeek } from "@/lib/discount-utils";
import { Badge, Button, Field, Textarea } from "@/components/stash-ui";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/discounts/$discountId")({
  loader: async ({ context, params }) => {
    const result = await context.queryClient.ensureQueryData(discountQuery(params.discountId));
    if (!result) throw notFound();
    return result;
  },
  head: () => ({
    meta: [
      { title: "Discount details — Stash" },
      {
        name: "description",
        content: "See student discount conditions, required card, address and last checked date.",
      },
      { property: "og:title", content: "Discount details — Stash" },
      {
        property: "og:description",
        content: "Everything you need to know before using this student discount.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  errorComponent: ({ error }) => (
    <div role="alert" className="rounded-2xl bg-peach p-6 text-primary">
      We couldn’t load this discount. {error instanceof Error ? error.message : "Please try again."}
    </div>
  ),
  notFoundComponent: () => (
    <div className="rounded-[28px] bg-card p-10 text-center">
      <h1 className="font-display text-2xl font-bold text-primary">
        This discount is no longer available.
      </h1>
      <Link to="/home" className="mt-5 inline-block">
        <Button>Back to discounts</Button>
      </Link>
    </div>
  ),
  component: DiscountDetails,
});

function DiscountDetails() {
  const { discountId } = Route.useParams();
  const { data } = useSuspenseQuery(discountQuery(discountId));
  const [showReport, setShowReport] = useState(false);
  const [reason, setReason] = useState("");
  const [reportSent, setReportSent] = useState(false);
  const queryClient = useQueryClient();
  if (!data) return null;
  const { discount } = data;
  const favouriteMutation = useMutation({
    mutationFn: () => toggleFavourite({ data: { discountId, favourite: !data.isFavourite } }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["discounts"] }),
        queryClient.invalidateQueries({ queryKey: ["discount", discountId] }),
        queryClient.invalidateQueries({ queryKey: ["profile"] }),
      ]);
      toast.success(data.isFavourite ? "Removed from favourites." : "Saved to favourites.");
    },
    onError: (error) => toast.error(error.message),
  });
  const reportMutation = useMutation({
    mutationFn: () => reportDiscount({ data: { discountId, reason } }),
    onSuccess: () => {
      setReportSent(true);
      setShowReport(false);
      setReason("");
      toast.success("Thanks — our admin team will review it.");
    },
    onError: (error) => toast.error(error.message),
  });
  return (
    <div className="mx-auto max-w-3xl animate-rise">
      <Link
        to="/home"
        className="mb-6 inline-flex items-center gap-2 text-sm font-bold text-primary hover:text-coral-dark"
      >
        <ArrowLeft className="size-4" /> Back to your discounts
      </Link>
      <article className="overflow-hidden rounded-[30px] border border-border bg-card shadow-sm">
        <div className="bg-primary p-6 text-primary-foreground sm:p-9">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="coral">{discount.category}</Badge>
            {isNewThisWeek(discount) && <Badge tone="green">New this week</Badge>}
            {discount.sample_data && (
              <Badge className="bg-primary-foreground/10 text-primary-foreground">
                Sample discount
              </Badge>
            )}
          </div>
          <h1 className="mt-6 font-display text-3xl font-extrabold tracking-[-0.045em] sm:text-4xl">
            {discount.business_name}
          </h1>
          <p className="mt-3 max-w-xl text-2xl font-bold leading-snug text-accent">
            {discount.discount_text}
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Button
              variant="accent"
              onClick={() => favouriteMutation.mutate()}
              busy={favouriteMutation.isPending}
            >
              <Heart className={cn("size-5", data.isFavourite && "fill-accent-foreground")} />
              {data.isFavourite ? "Saved" : "Save discount"}
            </Button>
            <Button variant="secondary" onClick={() => setShowReport((value) => !value)}>
              <Flag className="size-4" /> Report this discount
            </Button>
          </div>
        </div>
        <div className="grid gap-0 sm:grid-cols-2">
          <div className="border-b border-border p-6 sm:border-r sm:p-8">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
              <Ticket className="size-4 text-coral-dark" /> Required card
            </div>
            <p className="mt-3 font-display text-lg font-bold text-primary">{discount.card_name}</p>
            <p className="mt-2 text-sm text-muted-foreground">Present this card before paying.</p>
            {!data.ownsCard && (
              <Badge tone="coral" className="mt-4">
                Not in your selected cards
              </Badge>
            )}
          </div>
          <div className="border-b border-border p-6 sm:p-8">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
              <CalendarCheck className="size-4 text-coral-dark" /> Last checked
            </div>
            <p className="mt-3 font-display text-lg font-bold text-primary">
              {formatCheckedDate(discount.last_checked)}
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              Offers can change. Confirm before your visit.
            </p>
          </div>
          <div className="border-b border-border p-6 sm:col-span-2 sm:p-8">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
              <BadgeCheck className="size-4 text-coral-dark" /> The fine print
            </div>
            <p className="mt-3 text-[15px] leading-relaxed text-foreground">
              {discount.conditions}
            </p>
          </div>
          <div className="p-6 sm:col-span-2 sm:p-8">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
              <MapPin className="size-4 text-coral-dark" /> Where to use it
            </div>
            <p className="mt-3 font-display text-lg font-bold text-primary">{discount.address}</p>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${discount.business_name}, ${discount.address}`)}`}
              target="_blank"
              rel="noreferrer"
              className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-coral-dark underline underline-offset-4"
            >
              Get directions <ExternalLink className="size-4" />
            </a>
          </div>
        </div>
      </article>
      {showReport && !reportSent && (
        <section className="mt-5 rounded-[26px] border border-coral/30 bg-peach p-6 sm:p-8">
          <h2 className="font-display text-xl font-bold text-primary">What seems wrong?</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Tell us if the offer ended, the amount changed, or the business wouldn’t accept it.
          </p>
          <form
            className="mt-5 space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              reportMutation.mutate();
            }}
          >
            <Field
              label="Reason"
              hint="At least 10 characters. Your report is visible to you and Stash admins."
            >
              <Textarea
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                minLength={10}
                maxLength={1000}
                placeholder="For example: The business said this offer ended last month…"
                required
              />
            </Field>
            <div className="flex gap-3">
              <Button type="submit" busy={reportMutation.isPending}>
                Send report
              </Button>
              <Button type="button" variant="ghost" onClick={() => setShowReport(false)}>
                Cancel
              </Button>
            </div>
          </form>
        </section>
      )}
      {reportSent && (
        <div className="mt-5 flex gap-3 rounded-2xl bg-mint p-5 text-sm text-primary">
          <ShieldCheck className="size-5 shrink-0" />
          <p>
            <strong>Report received.</strong> Thanks for helping keep Stash useful for other
            students.
          </p>
        </div>
      )}
    </div>
  );
}
