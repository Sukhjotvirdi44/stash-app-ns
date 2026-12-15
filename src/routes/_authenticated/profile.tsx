import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Heart, IdCard, LogOut, MapPin, ShieldCheck, UserRound } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { profileQuery } from "@/lib/queries";
import { updateProfile } from "@/lib/stash.functions";
import { Badge, Button, Field, Input, PageHeading } from "@/components/stash-ui";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({
    meta: [
      { title: "Your profile — Stash" },
      {
        name: "description",
        content: "Manage your Stash display name, student cards, favourites and account.",
      },
      { property: "og:title", content: "Your profile — Stash" },
      { property: "og:description", content: "Manage your Stash student account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const { data: profile } = useSuspenseQuery(profileQuery());
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [signingOut, setSigningOut] = useState(false);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const mutation = useMutation({
    mutationFn: () => updateProfile({ data: { displayName } }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["profile"] });
      toast.success("Display name saved.");
    },
    onError: (error) => toast.error(error.message),
  });
  async function signOut() {
    setSigningOut(true);
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", search: { mode: "signin" }, replace: true });
  }
  return (
    <div className="mx-auto max-w-3xl animate-rise">
      <PageHeading
        eyebrow="Your account"
        title="Profile"
        description="Keep your details and student wallet up to date."
      />
      <section className="rounded-[28px] bg-primary p-6 text-primary-foreground sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="grid size-16 place-items-center rounded-[22px] bg-accent text-accent-foreground">
            <UserRound className="size-8" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="truncate font-display text-2xl font-bold">
              {profile.displayName || "Stash student"}
            </h2>
            <p className="mt-1 truncate text-sm text-primary-foreground/65">{profile.email}</p>
          </div>
          <Badge tone="coral">{profile.isAdmin ? "Admin" : "Student"}</Badge>
        </div>
        <div className="mt-7 grid grid-cols-2 gap-3">
          <Link
            to="/cards"
            className="rounded-2xl bg-primary-foreground/10 p-4 transition hover:bg-primary-foreground/15"
          >
            <IdCard className="size-5 text-accent" />
            <p className="mt-3 font-display text-2xl font-bold">{profile.cardCount}</p>
            <p className="text-xs text-primary-foreground/65">My cards</p>
          </Link>
          <Link
            to="/favourites"
            className="rounded-2xl bg-primary-foreground/10 p-4 transition hover:bg-primary-foreground/15"
          >
            <Heart className="size-5 text-accent" />
            <p className="mt-3 font-display text-2xl font-bold">{profile.favouriteCount}</p>
            <p className="text-xs text-primary-foreground/65">Favourites</p>
          </Link>
        </div>
      </section>
      <section className="mt-6 rounded-[28px] border border-border bg-card p-6 sm:p-8">
        <h2 className="font-display text-xl font-bold text-primary">Account details</h2>
        <form
          className="mt-6 space-y-5"
          onSubmit={(event) => {
            event.preventDefault();
            mutation.mutate();
          }}
        >
          <Field label="Display name" hint="This is the name Stash uses to greet you.">
            <Input
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              minLength={2}
              maxLength={60}
              autoComplete="name"
              required
            />
          </Field>
          <Field label="Email" hint="Your sign-in email can’t be edited here.">
            <Input value={profile.email} disabled />
          </Field>
          <Button
            type="submit"
            busy={mutation.isPending}
            disabled={displayName.trim() === profile.displayName}
          >
            Save changes
          </Button>
        </form>
      </section>
      <section className="mt-6 rounded-[28px] border border-border bg-card p-6 sm:p-8">
        <h2 className="font-display text-xl font-bold text-primary">Privacy & access</h2>
        <div className="mt-5 space-y-4 text-sm leading-relaxed text-muted-foreground">
          <p className="flex gap-3">
            <MapPin className="mt-0.5 size-5 shrink-0 text-coral-dark" />
            <span>
              Near me uses your browser location only to sort your current list. Stash never stores
              your location.
            </span>
          </p>
          <p className="flex gap-3">
            <ShieldCheck className="mt-0.5 size-5 shrink-0 text-coral-dark" />
            <span>
              Only you can see and edit your selected cards, favourites and discount reports.
            </span>
          </p>
        </div>
        {profile.isAdmin && (
          <Link to="/admin" className="mt-6 inline-block">
            <Button variant="secondary">
              <ShieldCheck className="size-4" /> Open admin dashboard
            </Button>
          </Link>
        )}
      </section>
      <Button
        variant="ghost"
        className="mt-6 text-destructive hover:bg-destructive/10"
        onClick={signOut}
        busy={signingOut}
      >
        <LogOut className="size-4" /> Log out
      </Button>
    </div>
  );
}
