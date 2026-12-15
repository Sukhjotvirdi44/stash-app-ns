import { useState } from "react";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  CheckCircle2,
  Flag,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { adminQuery, profileQuery } from "@/lib/queries";
import {
  createDiscount,
  deactivateDiscount,
  deleteDiscount,
  resolveReport,
  updateDiscount,
} from "@/lib/stash.functions";
import { CATEGORIES, type Discount, type DiscountInput } from "@/lib/stash.types";
import { formatCheckedDate } from "@/lib/discount-utils";
import { Badge, Button, Field, Input, PageHeading, Select, Textarea } from "@/components/stash-ui";

export const Route = createFileRoute("/_authenticated/admin")({
  beforeLoad: async ({ context }) => {
    const profile = await context.queryClient.ensureQueryData(profileQuery());
    if (!profile.isAdmin) throw redirect({ to: "/home" });
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(adminQuery()),
  head: () => ({
    meta: [
      { title: "Discount admin — Stash" },
      {
        name: "description",
        content: "Manage the Stash student discount catalogue and review student reports.",
      },
      { property: "og:title", content: "Discount admin — Stash" },
      { property: "og:description", content: "Manage student discounts and review reports." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  errorComponent: ({ error }) => (
    <div role="alert" className="rounded-2xl bg-peach p-6 text-primary">
      Admin data couldn’t load. {error instanceof Error ? error.message : "Please try again."}
    </div>
  ),
  notFoundComponent: () => <div>Admin data not found.</div>,
  component: AdminPage,
});

function blankDiscount(cardId = ""): DiscountInput {
  return {
    business_name: "",
    category: "Food",
    discount_text: "",
    card_id: cardId,
    conditions: "",
    address: "",
    lat: 44.6488,
    lng: -63.5752,
    last_checked: new Date().toISOString().slice(0, 10),
    active: true,
    sample_data: false,
  };
}

function AdminPage() {
  const { data } = useSuspenseQuery(adminQuery());
  const [tab, setTab] = useState<"discounts" | "reports">("discounts");
  const [editing, setEditing] = useState<Discount | "new" | null>(null);
  const queryClient = useQueryClient();
  const openReports = data.reports.filter((report) => report.status === "open").length;
  async function refreshed(message: string) {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["admin"] }),
      queryClient.invalidateQueries({ queryKey: ["discounts"] }),
    ]);
    toast.success(message);
  }
  const removeMutation = useMutation({
    mutationFn: (id: string) => deleteDiscount({ data: { id } }),
    onSuccess: () => refreshed("Discount removed."),
    onError: (error) => toast.error(error.message),
  });
  const resolveMutation = useMutation({
    mutationFn: (id: string) => resolveReport({ data: { id } }),
    onSuccess: () => refreshed("Report marked resolved."),
    onError: (error) => toast.error(error.message),
  });
  const deactivateMutation = useMutation({
    mutationFn: (id: string) => deactivateDiscount({ data: { id } }),
    onSuccess: () => refreshed("Discount deactivated."),
    onError: (error) => toast.error(error.message),
  });

  return (
    <div className="animate-rise">
      <PageHeading
        eyebrow="Admin workspace"
        title="Keep Stash accurate."
        description="Manage the catalogue and act on student reports. Sample listings stay clearly labelled."
        action={
          <Button variant="accent" onClick={() => setEditing("new")}>
            <Plus className="size-5" /> Add discount
          </Button>
        }
      />
      <div className="mb-6 grid grid-cols-3 gap-3">
        <div className="rounded-2xl border border-border bg-card p-4 sm:p-5">
          <p className="font-display text-2xl font-extrabold text-primary">
            {data.discounts.length}
          </p>
          <p className="mt-1 text-xs font-semibold text-muted-foreground">Total discounts</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4 sm:p-5">
          <p className="font-display text-2xl font-extrabold text-primary">
            {data.discounts.filter((item) => item.active).length}
          </p>
          <p className="mt-1 text-xs font-semibold text-muted-foreground">Active</p>
        </div>
        <button
          onClick={() => setTab("reports")}
          className="cursor-pointer rounded-2xl border border-border bg-peach p-4 text-left sm:p-5"
        >
          <p className="font-display text-2xl font-extrabold text-primary">{openReports}</p>
          <p className="mt-1 text-xs font-semibold text-muted-foreground">Open reports</p>
        </button>
      </div>
      <div className="mb-6 flex gap-2 rounded-full bg-lavender p-1.5 sm:w-fit">
        <button
          onClick={() => setTab("discounts")}
          className={`min-h-10 flex-1 cursor-pointer rounded-full px-5 text-sm font-bold sm:flex-none ${tab === "discounts" ? "bg-card text-primary shadow-sm" : "text-muted-foreground"}`}
        >
          <ShieldCheck className="mr-1.5 inline size-4" /> Discounts
        </button>
        <button
          onClick={() => setTab("reports")}
          className={`min-h-10 flex-1 cursor-pointer rounded-full px-5 text-sm font-bold sm:flex-none ${tab === "reports" ? "bg-card text-primary shadow-sm" : "text-muted-foreground"}`}
        >
          <Flag className="mr-1.5 inline size-4" /> Reports{" "}
          {openReports > 0 && (
            <span className="ml-1 rounded-full bg-accent px-2 py-0.5 text-[10px] text-accent-foreground">
              {openReports}
            </span>
          )}
        </button>
      </div>

      {tab === "discounts" ? (
        <div className="overflow-hidden rounded-[24px] border border-border bg-card">
          <div className="hidden grid-cols-[1.25fr_0.8fr_0.7fr_0.55fr_auto] gap-4 border-b border-border bg-lavender px-5 py-3 text-xs font-extrabold uppercase tracking-wider text-muted-foreground lg:grid">
            <span>Business</span>
            <span>Card</span>
            <span>Last checked</span>
            <span>Status</span>
            <span className="sr-only">Actions</span>
          </div>
          <div className="divide-y divide-border">
            {data.discounts.map((discount) => (
              <div
                key={discount.id}
                className="grid gap-4 p-5 lg:grid-cols-[1.25fr_0.8fr_0.7fr_0.55fr_auto] lg:items-center"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-sm font-bold text-primary">
                      {discount.business_name}
                    </h2>
                    {discount.sample_data && <Badge tone="neutral">Sample</Badge>}
                  </div>
                  <p className="mt-1.5 text-sm text-coral-dark">{discount.discount_text}</p>
                  <p className="mt-1 text-xs text-muted-foreground lg:hidden">
                    {discount.category} · {discount.card_name} · Checked{" "}
                    {formatCheckedDate(discount.last_checked)}
                  </p>
                </div>
                <p className="hidden text-sm text-muted-foreground lg:block">
                  {discount.card_name}
                </p>
                <p className="hidden text-sm text-muted-foreground lg:block">
                  {formatCheckedDate(discount.last_checked)}
                </p>
                <div className="hidden lg:block">
                  <Badge tone={discount.active ? "green" : "neutral"}>
                    {discount.active ? "Active" : "Inactive"}
                  </Badge>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={discount.active ? "green" : "neutral"} className="lg:hidden">
                    {discount.active ? "Active" : "Inactive"}
                  </Badge>
                  <Button size="sm" variant="secondary" onClick={() => setEditing(discount)}>
                    <Pencil className="size-3.5" /> Edit
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="text-destructive"
                    aria-label={`Delete ${discount.business_name}`}
                    disabled={removeMutation.isPending}
                    onClick={() => {
                      if (
                        window.confirm(`Remove ${discount.business_name}? This cannot be undone.`)
                      )
                        removeMutation.mutate(discount.id);
                    }}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {data.reports.length === 0 ? (
            <div className="rounded-[24px] border border-dashed border-primary/20 bg-card p-12 text-center">
              <CheckCircle2 className="mx-auto size-8 text-coral-dark" />
              <h2 className="mt-4 font-display text-xl font-bold text-primary">No reports yet</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Student reports will appear here for review.
              </p>
            </div>
          ) : (
            data.reports.map((report) => (
              <article
                key={report.id}
                className="rounded-[24px] border border-border bg-card p-5 sm:p-6"
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={report.status === "open" ? "coral" : "green"}>
                        {report.status === "open" ? (
                          <AlertCircle className="size-3" />
                        ) : (
                          <CheckCircle2 className="size-3" />
                        )}
                        {report.status}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        {new Intl.DateTimeFormat("en-CA", { dateStyle: "medium" }).format(
                          new Date(report.created_at),
                        )}
                      </span>
                    </div>
                    <h2 className="mt-3 font-display text-lg font-bold text-primary">
                      {report.business_name}
                    </h2>
                    <p className="mt-3 max-w-3xl text-sm leading-relaxed text-foreground">
                      {report.reason}
                    </p>
                  </div>
                </div>
                {report.status === "open" && (
                  <div className="mt-5 flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      onClick={() => resolveMutation.mutate(report.id)}
                      disabled={resolveMutation.isPending}
                    >
                      <CheckCircle2 className="size-4" /> Mark resolved
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => deactivateMutation.mutate(report.discount_id)}
                      disabled={deactivateMutation.isPending}
                    >
                      Deactivate discount
                    </Button>
                  </div>
                )}
              </article>
            ))
          )}
        </div>
      )}
      {editing && (
        <DiscountForm
          editing={editing}
          cards={data.cards}
          onClose={() => setEditing(null)}
          onSaved={async () => {
            setEditing(null);
            await refreshed(editing === "new" ? "Discount added." : "Discount saved.");
          }}
        />
      )}
    </div>
  );
}

function DiscountForm({
  editing,
  cards,
  onClose,
  onSaved,
}: {
  editing: Discount | "new";
  cards: { id: string; name: string }[];
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [form, setForm] = useState<DiscountInput>(() =>
    editing === "new"
      ? blankDiscount(cards[0]?.id)
      : {
          business_name: editing.business_name,
          category: editing.category,
          discount_text: editing.discount_text,
          card_id: editing.card_id,
          conditions: editing.conditions,
          address: editing.address,
          lat: editing.lat,
          lng: editing.lng,
          last_checked: editing.last_checked,
          active: editing.active,
          sample_data: editing.sample_data,
        },
  );
  const [busy, setBusy] = useState(false);
  function set<K extends keyof DiscountInput>(key: K, value: DiscountInput[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      if (editing === "new") await createDiscount({ data: form });
      else await updateDiscount({ data: { id: editing.id, discount: form } });
      await onSaved();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Check the discount details and try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <div
      className="fixed inset-0 z-[70] overflow-y-auto bg-primary/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="discount-form-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <form
        onSubmit={submit}
        className="mx-auto my-4 max-w-2xl rounded-[28px] bg-card p-6 shadow-2xl sm:p-8"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-coral-dark">
              Catalogue editor
            </p>
            <h2
              id="discount-form-title"
              className="mt-2 font-display text-2xl font-extrabold text-primary"
            >
              {editing === "new" ? "Add a discount" : `Edit ${editing.business_name}`}
            </h2>
          </div>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            onClick={onClose}
            aria-label="Close editor"
          >
            <X />
          </Button>
        </div>
        <div className="mt-7 grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Field label="Business name">
              <Input
                value={form.business_name}
                onChange={(e) => set("business_name", e.target.value)}
                minLength={2}
                maxLength={120}
                required
              />
            </Field>
          </div>
          <Field label="Category">
            <Select
              value={form.category}
              onChange={(e) => set("category", e.target.value as DiscountInput["category"])}
            >
              {CATEGORIES.map((category) => (
                <option key={category}>{category}</option>
              ))}
            </Select>
          </Field>
          <Field label="Required card">
            <Select value={form.card_id} onChange={(e) => set("card_id", e.target.value)} required>
              <option value="" disabled>
                Choose a card
              </option>
              {cards.map((card) => (
                <option key={card.id} value={card.id}>
                  {card.name}
                </option>
              ))}
            </Select>
          </Field>
          <div className="sm:col-span-2">
            <Field label="Discount">
              <Input
                value={form.discount_text}
                onChange={(e) => set("discount_text", e.target.value)}
                minLength={3}
                maxLength={180}
                placeholder="For example: 15% off your food bill"
                required
              />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Conditions">
              <Textarea
                value={form.conditions}
                onChange={(e) => set("conditions", e.target.value)}
                minLength={3}
                maxLength={1000}
                required
              />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Address">
              <Input
                value={form.address}
                onChange={(e) => set("address", e.target.value)}
                minLength={3}
                maxLength={240}
                required
              />
            </Field>
          </div>
          <Field label="Latitude">
            <Input
              type="number"
              step="any"
              value={form.lat}
              onChange={(e) => set("lat", e.target.valueAsNumber)}
              min={43}
              max={47}
              required
            />
          </Field>
          <Field label="Longitude">
            <Input
              type="number"
              step="any"
              value={form.lng}
              onChange={(e) => set("lng", e.target.valueAsNumber)}
              min={-67}
              max={-59}
              required
            />
          </Field>
          <Field label="Last checked">
            <Input
              type="date"
              value={form.last_checked}
              onChange={(e) => set("last_checked", e.target.value)}
              required
            />
          </Field>
          <div className="flex items-end gap-5 pb-2">
            <label className="flex items-center gap-2 text-sm font-bold text-primary">
              <input
                type="checkbox"
                className="size-5 accent-[var(--color-primary)]"
                checked={form.active}
                onChange={(e) => set("active", e.target.checked)}
              />{" "}
              Active
            </label>
            <label className="flex items-center gap-2 text-sm font-bold text-primary">
              <input
                type="checkbox"
                className="size-5 accent-[var(--color-primary)]"
                checked={form.sample_data}
                onChange={(e) => set("sample_data", e.target.checked)}
              />{" "}
              Sample data
            </label>
          </div>
        </div>
        <div className="mt-8 flex justify-end gap-3">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="accent" busy={busy}>
            {editing === "new" ? "Add discount" : "Save changes"}
          </Button>
        </div>
      </form>
    </div>
  );
}
