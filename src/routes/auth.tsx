import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { toast } from "sonner";
import { Mail } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { listMyKeys } from "@/lib/keys.functions";
import { Button } from "@/components/ui/button";
import { clearAuthIntent, readAuthIntent, rememberAuthIntent, safeAuthPath } from "@/lib/auth-intent";

function GoogleLogo() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true">
      <path fill="#4285F4" d="M23.49 12.27c0-.85-.08-1.66-.22-2.45H12v4.64h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.86c2.26-2.09 3.57-5.17 3.57-8.81Z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.96-1.07 7.94-2.91l-3.86-3c-1.08.72-2.45 1.15-4.08 1.15-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09A12 12 0 0 0 12 24Z" />
      <path fill="#FBBC05" d="M5.27 14.28A7.2 7.2 0 0 1 4.89 12c0-.79.14-1.56.38-2.28V6.63H1.29a12 12 0 0 0 0 10.74l3.98-3.09Z" />
      <path fill="#EA4335" d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.42-3.42A11.97 11.97 0 0 0 12 0 12 12 0 0 0 1.29 6.63l3.98 3.09C6.22 6.88 8.87 4.77 12 4.77Z" />
    </svg>
  );
}

function AppleLogo() {
  return (
    <svg viewBox="0 0 24 24" className="size-4 fill-foreground" aria-hidden="true">
      <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.53 4.08ZM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25Z" />
    </svg>
  );
}

function MicrosoftLogo() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true">
      <path fill="#F25022" d="M1 1h10.5v10.5H1z" />
      <path fill="#7FBA00" d="M12.5 1H23v10.5H12.5z" />
      <path fill="#00A4EF" d="M1 12.5h10.5V23H1z" />
      <path fill="#FFB900" d="M12.5 12.5H23V23H12.5z" />
    </svg>
  );
}

export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>): { next?: string } => {
    const next = typeof s['next'] === "string" ? s['next'] : "";
    // only same-origin relative paths may be resumed after sign-in
    const safe = safeAuthPath(next);
    return safe ? { next: safe } : {};
  },
  head: () => ({
    meta: [
      { title: "Sign in or create an account — Agent Nexus (agentnexus.app)" },
      {
        name: "description",
        content:
          "Sign in or create an Agent Nexus account to manage API keys, submit services and subscribe. Browsing the registry needs no account.",
      },
      { property: "og:title", content: "Sign in or create an account — Agent Nexus (agentnexus.app)" },
      {
        property: "og:description",
        content: "Access the registry of callable surfaces for AI agents.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const { next } = Route.useSearch();
  const fetchKeys = useServerFn(listMyKeys);
  const continuing = useRef(false);
  // Every sign-in flow (password, Google/Apple/Microsoft, email link) comes back here,
  // so an account without an active key — Free or Pro — is guided to create one first.
  const backHere = () => `${window.location.origin}/auth${next ? `?next=${encodeURIComponent(next)}` : ""}`;
  const afterAuth = async () => {
    const { data } = await supabase.auth.getSession();
    if (!data.session || continuing.current) return;
    continuing.current = true;
    const destination = next ?? readAuthIntent(sessionStorage);
    clearAuthIntent();
    if (destination?.startsWith("/pricing?plan=")) {
      navigate({ href: destination, replace: true });
      return;
    }
    try {
      const { keys } = await fetchKeys();
      if (!keys.some((k) => !k.revoked_at)) {
        navigate({ to: "/keys", search: { welcome: 1, ...(destination ? { next: destination } : {}) }, replace: true });
        return;
      }
    } catch {
      /* fall through to the registry */
    }
    if (destination) {
      navigate({ href: destination, replace: true });
      return;
    }
    navigate({ to: "/registry", replace: true });
  };
  const isPurchase = next?.startsWith("/pricing?plan=") ?? false;
  const [mode, setMode] = useState<"signin" | "signup">(isPurchase ? "signup" : "signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (next) rememberAuthIntent(next);
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) void afterAuth();
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      // Defer outside the auth callback: getSession can otherwise deadlock.
      if (session) setTimeout(() => { void afterAuth(); }, 0);
    });
    return () => listener.subscription.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigate, next]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: backHere(),
            data: { display_name: displayName || email.split("@")[0] },
          },
        });
        if (error) throw error;
        if (!data.session) {
          setSent(true);
          return;
        }
        await afterAuth();
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        await afterAuth();
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Authentication failed");
    } finally {
      setBusy(false);
    }
  }

  async function handleOAuth(provider: "google" | "apple" | "microsoft", label: string) {
    setBusy(true);
    rememberAuthIntent(next ?? readAuthIntent(sessionStorage));
    const result = await lovable.auth.signInWithOAuth(provider, {
      redirect_uri: `${window.location.origin}/auth`,
    });
    if (result.error) {
      setBusy(false);
      toast.error(`${label} sign-in failed`);
      return;
    }
    if (result.redirected) return;
    await afterAuth();
  }

  async function handleMagicLink() {
    if (!email) {
      toast.error("Enter your email address first");
      return;
    }
    setBusy(true);
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          emailRedirectTo: backHere(),
        },
      });
      if (error) throw error;
      setSent(true);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not send the link");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-6 text-foreground">
      <div className="w-full max-w-sm">
        <Link
          to="/"
          className="flex items-center gap-2.5 font-mono text-xs tracking-[0.12em] uppercase text-muted-foreground transition-colors hover:text-foreground"
        >
          <span className="inline-block size-1.5 rounded-full bg-primary" />
          Agent Nexus.APP
        </Link>

        <h1 className="mt-8 text-2xl font-medium tracking-tight">
          {mode === "signin" ? "Sign in" : "Create an account"}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {isPurchase
            ? "Create an account or sign in before payment. Your subscription and API keys will belong to this account."
            : mode === "signin"
              ? "Sign in to manage your API keys and submit your services."
              : "Create an account to manage your API keys, submit your services and subscribe later without recreating a key."}
        </p>

        {sent ? (
          <div className="mt-8 rounded-xl border border-border bg-card/60 p-4">
            <p className="text-sm text-muted-foreground">
              Check your inbox — open the link we just sent to {email} to continue. It can take a
              minute to arrive, and it may land in spam.
            </p>
            <div className="mt-4 flex flex-wrap gap-4 font-mono text-[11px] uppercase tracking-widest">
              <button
                onClick={handleMagicLink}
                disabled={busy}
                className="text-primary transition-opacity hover:opacity-80 disabled:opacity-50"
              >
                Resend the link
              </button>
              <button
                onClick={() => {
                  setSent(false);
                  setPassword("");
                }}
                className="text-muted-foreground transition-colors hover:text-foreground"
              >
                Use another address
              </button>
            </div>
          </div>
        ) : (
          <>
            <form onSubmit={handleSubmit} className="mt-8 space-y-3">
              {mode === "signup" && (
                <input
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Display name"
                  autoComplete="nickname"
                  maxLength={60}
                  className="h-11 w-full rounded-lg border border-border bg-card/50 px-3 text-sm outline-hidden placeholder:text-muted-foreground/60 focus:border-primary"
                />
              )}
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                autoComplete="email"
                className="h-11 w-full rounded-lg border border-border bg-card/50 px-3 text-sm outline-hidden placeholder:text-muted-foreground/60 focus:border-primary"
              />
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password (8+ characters)"
                autoComplete={mode === "signin" ? "current-password" : "new-password"}
                className="h-11 w-full rounded-lg border border-border bg-card/50 px-3 text-sm outline-hidden placeholder:text-muted-foreground/60 focus:border-primary"
              />
              <Button
                type="submit"
                disabled={busy}
                className="h-11 w-full rounded-lg bg-primary text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                {mode === "signin" ? "Sign in" : "Create account"}
              </Button>
            </form>

            <div className="my-5 flex items-center gap-3 font-mono text-[10px] uppercase tracking-widest text-muted-foreground/60">
              <span className="h-px flex-1 bg-border" /> or <span className="h-px flex-1 bg-border" />
            </div>

            <div className="space-y-2">
              {(
                [
                  ["google", "Google", <GoogleLogo key="google" />],
                  ["apple", "Apple", <AppleLogo key="apple" />],
                  ["microsoft", "Microsoft", <MicrosoftLogo key="microsoft" />],
                ] as const
              ).map(([provider, label, logo]) => (
                <button
                  key={provider}
                  onClick={() => handleOAuth(provider, label)}
                  disabled={busy}
                  className="flex h-11 w-full items-center justify-center gap-2.5 rounded-lg border border-border bg-card/50 text-sm font-medium transition-colors hover:bg-accent disabled:opacity-50"
                >
                  {logo}
                  Continue with {label}
                </button>
              ))}
              <button
                onClick={handleMagicLink}
                disabled={busy}
                className="flex h-11 w-full items-center justify-center gap-2.5 rounded-lg border border-border bg-card/50 text-sm font-medium transition-colors hover:bg-accent disabled:opacity-50"
              >
                <Mail className="size-4 text-muted-foreground" aria-hidden="true" />
                Email me a sign-in link
              </button>
            </div>

            <button
              onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
              className="mt-6 w-full text-center text-xs text-muted-foreground transition-colors hover:text-foreground"
            >
              {mode === "signin"
                ? "No account yet? Create one"
                : "Already have an account? Sign in"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
