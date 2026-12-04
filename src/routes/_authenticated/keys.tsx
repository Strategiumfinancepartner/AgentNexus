import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { listMyKeys, createApiKey, revokeApiKey, ensureFirstApiKey } from "@/lib/keys.functions";
import { shouldCreateFirstKey } from "@/lib/key-onboarding";
import { KeyInstallation } from "@/components/key-installation";
import { safeAuthPath } from "@/lib/auth-intent";
import { getMyAccess } from "@/lib/registry.functions";
import { checkoutSyncState } from "@/lib/checkout-sync";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/keys")({
  validateSearch: (s: Record<string, unknown>): { welcome?: 1; checkout?: "success"; next?: string } => ({
    ...(s["welcome"] === 1 || s["welcome"] === "1" ? { welcome: 1 as const } : {}),
    ...(s["checkout"] === "success" ? { checkout: "success" as const } : {}),
    ...(safeAuthPath(s["next"]) ? { next: safeAuthPath(s["next"]) as string } : {}),
  }),
  head: () => ({
    meta: [
      { title: "API keys — Agent Nexus (agentnexus.app)" },
      {
        name: "description",
        content:
          "Create a free Agent Nexus API key to raise your daily discovery quota, and track how many calls your agents made today.",
      },
      { property: "og:title", content: "API keys — Agent Nexus (agentnexus.app)" },
      {
        property: "og:description",
        content: "Free keys raise the daily quota on the Agent Nexus discovery API.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: KeysPage,
});

function KeysPage() {
  const queryClient = useQueryClient();
  const { welcome, checkout, next } = Route.useSearch();
  const fetchKeys = useServerFn(listMyKeys);
  const fetchAccess = useServerFn(getMyAccess);
  const create = useServerFn(createApiKey);
  const revoke = useServerFn(revokeApiKey);
  const ensureFirst = useServerFn(ensureFirstApiKey);
  const autoAttempted = useRef(false);
  const [autoError, setAutoError] = useState(false);
  const [autoPending, setAutoPending] = useState(false);
  const [name, setName] = useState("");
  const [freshKey, setFreshKey] = useState<string | null>(null);

  const access = useQuery({ queryKey: ["access"], queryFn: () => fetchAccess() });
  const { data, isLoading } = useQuery({
    queryKey: ["api-keys"],
    queryFn: () => fetchKeys(),
  });

  const createMutation = useMutation({
    mutationFn: (keyName: string) => create({ data: { name: keyName || "default" } }),
    onSuccess: (result) => {
      setFreshKey(result.key);
      setName("");
      queryClient.invalidateQueries({ queryKey: ["api-keys"] });
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const revokeMutation = useMutation({
    mutationFn: (id: string) => revoke({ data: { id } }),
    onSuccess: () => {
      toast.success("Key revoked");
      queryClient.invalidateQueries({ queryKey: ["api-keys"] });
    },
    onError: () => toast.error("Could not revoke that key."),
  });

  const active = (data?.keys ?? []).filter((k) => !k.revoked_at);
  const quota = data?.quota;
  const [syncElapsed, setSyncElapsed] = useState(0);
  const syncState = checkoutSyncState(checkout === "success", quota?.tier, syncElapsed);
  const awaitingPayment = syncState !== "ready";

  useEffect(() => {
    if (!data || !shouldCreateFirstKey(data.keys.length, isLoading, awaitingPayment) || autoAttempted.current) return;
    autoAttempted.current = true;
    setAutoPending(true);
    void ensureFirst().then((result) => {
      if (result.key) setFreshKey(result.key);
      void queryClient.invalidateQueries({ queryKey: ["api-keys"] });
    }).catch(() => setAutoError(true)).finally(() => setAutoPending(false));
  }, [data, isLoading, awaitingPayment, ensureFirst, queryClient]);

  useEffect(() => {
    if (syncState !== "pending") return;
    void queryClient.invalidateQueries({ queryKey: ["api-keys"] });
    void queryClient.invalidateQueries({ queryKey: ["access"] });
    const interval = setInterval(() => {
      setSyncElapsed((elapsed) => elapsed + 2_000);
      void queryClient.invalidateQueries({ queryKey: ["api-keys"] });
      void queryClient.invalidateQueries({ queryKey: ["access"] });
    }, 2_000);
    return () => clearInterval(interval);
  }, [syncState, queryClient]);

  return (
    <AppShell hasSubscription={awaitingPayment || quota?.tier === "pro" || (access.data?.hasSubscription ?? false)}>
      <main className="pt-12 pb-24">
        <p className="font-mono text-[11px] tracking-[0.28em] uppercase text-primary">Access</p>
        <h1 className="mt-4 text-3xl font-medium tracking-tight">API keys</h1>
        <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground">
          The discovery API is open without a key, capped at 100 calls a day per address. A
          free key raises that to 1,000 calls a day. Agent Pro raises it to 50,000.
        </p>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">
          Keys created here belong to this account: the day you subscribe to Agent Pro, every key
          listed below jumps to 50,000 calls a day on its next call — nothing to recreate. A key
          minted anonymously on{" "}
          <Link to="/free-key" className="underline underline-offset-4 hover:text-foreground">
            /free-key
          </Link>{" "}
          has no account attached and stays at 1,000: create a key here instead if you plan to
          upgrade.
        </p>

        {awaitingPayment && (
          <div role="status" className="mt-8 border-y border-border py-5 text-sm text-muted-foreground">
            {syncState === "pending"
              ? "Confirming your subscription…"
              : "Subscription confirmation is taking longer than expected."}
            {syncState === "delayed" && (
              <Button variant="outline" className="ml-3" onClick={() => setSyncElapsed(0)}>
                Check again
              </Button>
            )}
          </div>
        )}

        {quota && !awaitingPayment && (
          <div className="mt-8 flex flex-wrap gap-8 border-y border-border/60 py-5 font-mono text-[11px] uppercase tracking-widest">
            <span>
              <span className="text-muted-foreground">tier</span>{" "}
              <span className="text-primary">{quota.tier}</span>
            </span>
            <span>
              <span className="text-muted-foreground">today</span> {quota.usedToday} /{" "}
              {quota.limit.toLocaleString("en-US")}
            </span>
            <span>
              <span className="text-muted-foreground">resets</span> 00:00 utc
            </span>
          </div>
        )}

        {welcome && quota && !awaitingPayment && active.length === 0 && !freshKey && (
          <div className="mt-8 rounded-xl border border-primary/40 bg-primary/[0.05] p-5">
            <p className="font-mono text-[10px] uppercase tracking-widest text-primary">
              Welcome to Agent Nexus
            </p>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Your account is ready. Your first key includes{" "}
              {quota?.tier === "pro" ? "50,000" : "1,000"} calls a day.
              {autoError ? " Automatic creation failed. Create it below to continue." : " Preparing your key…"}
            </p>
            <Button
              onClick={() => createMutation.mutate("default")}
              disabled={createMutation.isPending || !autoError}
              className="mt-4"
            >
              {createMutation.isPending ? "Creating…" : "Create my first key"}
            </Button>
          </div>
        )}

        <section className="mt-10">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              createMutation.mutate(name.trim());
            }}
            className="flex flex-wrap items-center gap-3"
          >
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Key name (e.g. research-agent)"
              maxLength={60}
              className="h-11 w-full max-w-xs rounded-lg border border-border bg-card/50 px-3 text-sm outline-hidden placeholder:text-muted-foreground/60 focus:border-primary"
            />
            <button
              type="submit"
              disabled={createMutation.isPending || awaitingPayment || autoPending || isLoading}
              className="font-mono text-[11px] uppercase tracking-widest text-primary transition-opacity hover:opacity-70 disabled:opacity-40"
            >
              {createMutation.isPending ? "Creating…" : "Create key →"}
            </button>
          </form>

          {freshKey && (
            <div className="mt-6 rounded-xl border border-primary/40 bg-primary/[0.05] p-4">
              <p className="font-mono text-[10px] uppercase tracking-widest text-primary">
                Copy it now — it is shown once
              </p>
              <code className="mt-3 block break-all font-mono text-xs">{freshKey}</code>
              <button
                onClick={() => {
                  void navigator.clipboard.writeText(freshKey);
                  toast.success("Copied");
                }}
                className="mt-3 font-mono text-[11px] uppercase tracking-widest text-primary transition-opacity hover:opacity-70"
              >
                Copy
              </button>
            </div>
          )}
        </section>

        <section className="mt-12">
          <h2 className="font-mono text-[11px] tracking-[0.28em] uppercase text-muted-foreground">
            Your keys
          </h2>
          {isLoading ? (
            <p className="mt-4 text-sm text-muted-foreground">Loading…</p>
          ) : active.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">No active key yet.</p>
          ) : (
            <ul className="mt-4 divide-y divide-border/60">
              {active.map((key) => (
                <li key={key.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                  <div>
                    <p className="text-sm">{key.name}</p>
                    <p className="mt-1 font-mono text-[11px] text-muted-foreground">
                      {key.key_prefix}…{" "}
                      {key.last_used_at
                        ? `last used ${new Date(key.last_used_at).toISOString().slice(0, 10)}`
                        : "never used"}
                    </p>
                  </div>
                  <button
                    onClick={() => revokeMutation.mutate(key.id)}
                    disabled={revokeMutation.isPending}
                    className="font-mono text-[11px] uppercase tracking-widest text-destructive transition-opacity hover:opacity-70 disabled:opacity-40"
                  >
                    Revoke
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <KeyInstallation apiKey={freshKey} />
        {next && active.length > 0 && <Button asChild className="mt-6"><a href={next}>Continue to my original page</a></Button>}
      </main>
    </AppShell>
  );
}
