import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { KeyRound } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button, Field, Input, Logo } from "@/components/stash-ui";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Choose a new Stash password" },
      { name: "description", content: "Choose a new password for your Stash student account." },
      { property: "og:title", content: "Choose a new Stash password" },
      {
        property: "og:description",
        content: "Choose a new password for your Stash student account.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ResetPassword,
});

function ResetPassword() {
  const navigate = useNavigate();
  const recovery = useRef(false);
  const [valid, setValid] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    recovery.current = window.location.hash.includes("type=recovery");
    supabase.auth
      .getSession()
      .then(({ data }) => setValid(recovery.current && Boolean(data.session)));
  }, []);
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (password.length < 8) {
      toast.error("Use at least 8 characters for your new password.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Password updated. Welcome back!");
    await navigate({ to: "/home", replace: true });
  }
  return (
    <main className="grid min-h-screen place-items-center bg-lavender px-5 py-10">
      <div className="w-full max-w-md rounded-[30px] border border-border bg-card p-8 shadow-sm">
        <Logo />
        {valid ? (
          <>
            <div className="mt-8 grid size-12 place-items-center rounded-2xl bg-peach text-primary">
              <KeyRound />
            </div>
            <h1 className="mt-5 font-display text-3xl font-extrabold tracking-tight text-primary">
              Choose a new password
            </h1>
            <p className="mt-3 text-sm text-muted-foreground">
              Use at least 8 characters. You’ll stay signed in after updating it.
            </p>
            <form onSubmit={submit} className="mt-7 space-y-5">
              <Field label="New password">
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                  minLength={8}
                  required
                />
              </Field>
              <Button type="submit" variant="accent" size="lg" busy={busy} className="w-full">
                Update password
              </Button>
            </form>
          </>
        ) : (
          <>
            <h1 className="mt-8 font-display text-2xl font-bold text-primary">
              This reset link isn’t active
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Open the link directly from your reset email, or request a fresh one.
            </p>
            <Link to="/forgot-password" className="mt-6 inline-block">
              <Button>Request a new link</Button>
            </Link>
          </>
        )}
      </div>
    </main>
  );
}
