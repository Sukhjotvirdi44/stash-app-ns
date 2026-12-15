import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, MailCheck } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button, Field, Input, Logo } from "@/components/stash-ui";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({
    meta: [
      { title: "Reset your Stash password" },
      {
        name: "description",
        content: "Request a secure password reset link for your Stash account.",
      },
      { property: "og:title", content: "Reset your Stash password" },
      {
        property: "og:description",
        content: "Request a secure password reset link for your Stash account.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ForgotPassword,
});

function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setSent(true);
  }
  return (
    <main className="grid min-h-screen place-items-center bg-lavender px-5 py-10">
      <div className="w-full max-w-md rounded-[30px] border border-border bg-card p-8 shadow-sm">
        <Link to="/" className="inline-block">
          <Logo />
        </Link>
        {sent ? (
          <div className="mt-9 text-center">
            <MailCheck className="mx-auto size-12 text-coral-dark" />
            <h1 className="mt-5 font-display text-2xl font-bold text-primary">Check your email</h1>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              If an account exists for {email}, a password reset link is on its way.
            </p>
          </div>
        ) : (
          <>
            <Link
              to="/auth"
              search={{ mode: "signin" }}
              className="mt-8 inline-flex items-center gap-2 text-sm font-bold text-primary"
            >
              <ArrowLeft className="size-4" /> Back to log in
            </Link>
            <h1 className="mt-5 font-display text-3xl font-extrabold tracking-tight text-primary">
              Reset your password
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Enter your account email and we’ll send you a secure reset link.
            </p>
            <form onSubmit={submit} className="mt-7 space-y-5">
              <Field label="Email">
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  placeholder="you@student.ca"
                  required
                />
              </Field>
              <Button type="submit" variant="accent" size="lg" busy={busy} className="w-full">
                Send reset link
              </Button>
            </form>
          </>
        )}
      </div>
    </main>
  );
}
