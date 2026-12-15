import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { MailCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button, Logo } from "@/components/stash-ui";

export const Route = createFileRoute("/auth/callback")({
  head: () => ({
    meta: [
      { title: "Confirming your Stash account" },
      { name: "description", content: "Finish confirming your Stash student account." },
      { property: "og:title", content: "Confirming your Stash account" },
      { property: "og:description", content: "Finish confirming your Stash student account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthCallback,
});

function AuthCallback() {
  const navigate = useNavigate();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      if (data.session) await navigate({ to: "/cards", replace: true });
      else setFailed(true);
    });
  }, [navigate]);
  return (
    <main className="grid min-h-screen place-items-center bg-lavender px-5">
      <div className="max-w-md text-center">
        <div className="flex justify-center">
          <Logo />
        </div>
        {failed ? (
          <>
            <MailCheck className="mx-auto mt-10 size-10 text-coral-dark" />
            <h1 className="mt-5 font-display text-2xl font-bold text-primary">One more step</h1>
            <p className="mt-3 text-muted-foreground">
              Log in with your new account to start choosing your cards.
            </p>
            <Link to="/auth" search={{ mode: "signin" }} className="mt-6 inline-block">
              <Button>Log in</Button>
            </Link>
          </>
        ) : (
          <>
            <div className="mx-auto mt-10 size-10 animate-spin rounded-full border-4 border-primary/15 border-t-accent" />
            <h1 className="mt-5 font-display text-2xl font-bold text-primary">
              Opening your Stash…
            </h1>
          </>
        )}
      </div>
    </main>
  );
}
