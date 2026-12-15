import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Check, MailCheck } from "lucide-react";
import { z } from "zod";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button, Field, Input, Logo } from "@/components/stash-ui";

const searchSchema = z.object({
  mode: z.enum(["signin", "signup"]).optional().catch("signin"),
  redirect: z.string().optional().catch(undefined),
});

export const Route = createFileRoute("/auth")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "Log in or join Stash" },
      {
        name: "description",
        content:
          "Create your Stash student account or log in to find discounts matched to your cards.",
      },
      { property: "og:title", content: "Log in or join Stash" },
      { property: "og:description", content: "Your student discounts are waiting." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const { mode = "signin", redirect } = Route.useSearch();
  const navigate = useNavigate();
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmationSent, setConfirmationSent] = useState(false);
  const isSignup = mode === "signup";

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!z.string().email().safeParse(email).success)
      return toast.error("Enter a valid email address.");
    if (password.length < 8) return toast.error("Use at least 8 characters for your password.");
    if (isSignup && displayName.trim().length < 2)
      return toast.error("Enter a display name with at least 2 characters.");
    setBusy(true);
    if (isSignup) {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { display_name: displayName.trim() },
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      setBusy(false);
      if (error) return toast.error(error.message);
      if (!data.session) return setConfirmationSent(true);
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      setBusy(false);
      if (error) return toast.error(error.message);
    }
    const destination =
      redirect?.startsWith("/") && !redirect.startsWith("//")
        ? redirect
        : isSignup
          ? "/cards"
          : "/home";
    await navigate({ to: destination as "/home" });
  }

  return (
    <main className="min-h-screen bg-lavender lg:grid lg:grid-cols-[0.9fr_1.1fr]">
      <section className="hidden min-h-screen flex-col justify-between bg-primary p-12 text-primary-foreground lg:flex">
        <Link to="/">
          <span className="inline-flex rounded-xl bg-card">
            <Logo />
          </span>
        </Link>
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-accent">
            Student money goes further here
          </p>
          <h1 className="mt-5 max-w-lg font-display text-5xl font-extrabold leading-[1.08] tracking-[-0.055em]">
            One account. Every discount your cards unlock.
          </h1>
          <div className="mt-9 space-y-4 text-primary-foreground/80">
            {[
              "Only see offers matched to your cards",
              "Save your go-to discounts",
              "Sort by distance around Halifax",
            ].map((text) => (
              <p key={text} className="flex items-center gap-3">
                <span className="grid size-6 place-items-center rounded-full bg-accent text-accent-foreground">
                  <Check className="size-3.5" />
                </span>
                {text}
              </p>
            ))}
          </div>
        </div>
        <p className="text-sm text-primary-foreground/50">
          Halifax + Dartmouth · Built for students
        </p>
      </section>
      <section className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center justify-between lg:hidden">
            <Link to="/">
              <Logo />
            </Link>
            <Link to="/" aria-label="Back to landing page">
              <ArrowLeft />
            </Link>
          </div>
          {confirmationSent ? (
            <div className="rounded-[30px] border border-border bg-card p-8 text-center shadow-sm sm:p-10">
              <div className="mx-auto grid size-16 place-items-center rounded-2xl bg-mint text-primary">
                <MailCheck className="size-8" />
              </div>
              <h2 className="mt-6 font-display text-3xl font-extrabold tracking-tight text-primary">
                Check your inbox
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
                We sent a confirmation link to <strong className="text-foreground">{email}</strong>.
                Open it to activate your account, then choose your student cards.
              </p>
              <Link to="/auth" search={{ mode: "signin" }} className="mt-7 inline-block">
                <Button>Back to log in</Button>
              </Link>
            </div>
          ) : (
            <div className="rounded-[30px] border border-border bg-card p-6 shadow-sm sm:p-9">
              <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-coral-dark">
                {isSignup ? "Join Stash" : "Welcome back"}
              </p>
              <h2 className="mt-2 font-display text-3xl font-extrabold tracking-[-0.045em] text-primary">
                {isSignup ? "Make your cards count." : "Your savings missed you."}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                {isSignup
                  ? "Create an account, then tell us which student cards you own."
                  : "Log in to find discounts matched to your wallet."}
              </p>
              <form onSubmit={submit} className="mt-7 space-y-5">
                {isSignup && (
                  <Field label="Display name">
                    <Input
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="What should we call you?"
                      autoComplete="name"
                      maxLength={60}
                      required
                    />
                  </Field>
                )}
                <Field label="Email">
                  <Input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@student.ca"
                    autoComplete="email"
                    maxLength={255}
                    required
                  />
                </Field>
                <Field label="Password" hint={isSignup ? "At least 8 characters." : undefined}>
                  <Input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete={isSignup ? "new-password" : "current-password"}
                    required
                  />
                </Field>
                {!isSignup && (
                  <div className="text-right">
                    <Link
                      to="/forgot-password"
                      className="text-sm font-bold text-primary underline decoration-coral/60 underline-offset-4"
                    >
                      Forgot password?
                    </Link>
                  </div>
                )}
                <Button type="submit" variant="accent" size="lg" busy={busy} className="w-full">
                  {isSignup ? "Create my account" : "Log in"}
                  <ArrowRight className="size-5" />
                </Button>
              </form>
              <p className="mt-7 text-center text-sm text-muted-foreground">
                {isSignup ? "Already have an account?" : "New to Stash?"}{" "}
                <Link
                  to="/auth"
                  search={{ mode: isSignup ? "signin" : "signup" }}
                  className="font-bold text-primary underline decoration-coral/60 underline-offset-4"
                >
                  {isSignup ? "Log in" : "Create an account"}
                </Link>
              </p>
            </div>
          )}
          <p className="mt-5 text-center text-xs leading-relaxed text-muted-foreground">
            Your location is used only when you ask and is never stored.
          </p>
        </div>
      </section>
    </main>
  );
}
