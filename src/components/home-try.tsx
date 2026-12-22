import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { CopyExample } from "@/components/copy-example";
import type { DiscoveryMatch } from "@/lib/registry-core";

type SearchResult = { matches: DiscoveryMatch[]; coverage: string };

export function HomeTry() {
  const [need, setNeed] = useState("");
  const [email, setEmail] = useState("");
  const discovery = useMutation({
    mutationFn: async (query: string): Promise<SearchResult> => {
      const response = await fetch(`/api/public/discover?${new URLSearchParams({ need: query, limit: "3" })}`);
      if (!response.ok) {
        throw new Error(response.status === 429 || response.status === 402
          ? "Your daily allowance has been reached. Try again tomorrow or use your key from your agent."
          : "Search is unavailable right now. Please try again.");
      }
      const data = await response.json() as SearchResult;
      if (!Array.isArray(data.matches)) throw new Error("Could not read the results. Please try again.");
      return data;
    },
    retry: false,
  });
  const mint = useMutation({
    mutationFn: async (): Promise<string> => {
      const response = await fetch("/api/public/keys", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ agent: "web-visitor", purpose: "homepage tool discovery", ...(email.trim() ? { email: email.trim() } : {}) }),
      });
      const data = await response.json() as { key?: string; detail?: string; error?: string };
      if (!response.ok || !data.key) throw new Error(data.detail || data.error || "Could not issue a key. Please try again.");
      return data.key;
    },
    retry: false,
  });

  return (
    <div className="mt-8 space-y-4">
      <section aria-label="Try live discovery" className="rounded-2xl border border-border bg-card/40 p-5 sm:p-6">
        <h2 className="text-base font-medium">Find a service for your agent</h2>
        <p className="mt-2 text-sm text-muted-foreground">Describe a task. Get live matches from Agent Nexus, without leaving this page.</p>
        <form className="mt-4 flex flex-col gap-3 sm:flex-row" onSubmit={(event) => {
          event.preventDefault();
          if (!discovery.isPending && need.trim().length >= 2) discovery.mutate(need.trim());
        }}>
          <label className="min-w-0 flex-1">
            <span className="sr-only">What does your agent need?</span>
            <input value={need} onChange={(event) => { setNeed(event.target.value); discovery.reset(); }} required minLength={2} maxLength={300}
              placeholder="e.g. send a transactional email" disabled={discovery.isPending}
              className="w-full rounded-xl border border-border bg-background px-3 py-3 text-sm focus:outline-2 focus:outline-primary" />
          </label>
          <button type="submit" disabled={discovery.isPending || need.trim().length < 2}
            className="shrink-0 rounded-xl bg-primary px-5 py-3 text-sm font-medium text-primary-foreground disabled:opacity-60">
            {discovery.isPending ? "Searching…" : "Find services"}
          </button>
        </form>
        <p className="mt-3 text-xs text-muted-foreground">100 calls/day without a key. Each search uses one call. No account, no card.</p>
        <div aria-live="polite" aria-busy={discovery.isPending}>
          {discovery.isError && <p role="alert" className="mt-4 text-sm text-destructive">{discovery.error instanceof Error ? discovery.error.message : "Network error. Please try again."}</p>}
          {discovery.data && <div className="mt-5">
            <p className="text-xs text-muted-foreground">{discovery.data.coverage === "none" ? "No direct match. These are suggested alternatives, not exact matches." : "Live results. Open a service to inspect its contract and health evidence."}</p>
            {discovery.data.matches.length === 0 && <p className="mt-3 text-sm">No services found. Try a more specific task.</p>}
            <ul className="mt-3 space-y-2">
              {discovery.data.matches.slice(0, 3).map((match) => <li key={match.slug}>
                <Link to="/registry/$slug" params={{ slug: match.slug }} className="block rounded-xl border border-border p-4 transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-primary">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium">{match.name}</span>
                    <span className="text-xs text-muted-foreground">{match.category.toUpperCase()} · Health: {match.current_health?.status ?? "unknown"}</span>
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">{match.summary}</p>
                  <span className="mt-3 block text-xs text-primary">Open service →</span>
                </Link>
              </li>)}
            </ul>
          </div>}
        </div>
      </section>

      <section id="home-free-key" aria-label="Get your free key here" className="scroll-mt-28 rounded-2xl border border-primary/30 bg-primary/5 p-5 sm:p-6">
        <h2 className="text-base font-medium">Your free key. 1,000 calls/day.</h2>
        {!mint.data ? <>
          <p className="mt-2 text-sm text-muted-foreground">Generate it here in one click. No account, no card. Works with HTTP, MCP and your own agents or scripts.</p>
          <form className="mt-4 space-y-3" onSubmit={(event) => { event.preventDefault(); if (!mint.isPending) mint.mutate(); }}>
            <label className="block">
              <span className="text-xs text-muted-foreground">Email for alerts (optional)</span>
              <input type="email" value={email} maxLength={200} onChange={(event) => setEmail(event.target.value)} disabled={mint.isPending}
                placeholder="you@company.com" className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-3 text-sm focus:outline-2 focus:outline-primary" />
            </label>
            <p className="text-xs text-muted-foreground">Leave it blank to get a key. Email alerts require confirmation and following a service.</p>
            <button type="submit" disabled={mint.isPending} className="rounded-xl bg-primary px-5 py-3 text-sm font-medium text-primary-foreground disabled:opacity-60">
              {mint.isPending ? "Issuing…" : "Generate my free key"}
            </button>
          </form>
        </> : <div aria-live="polite" className="mt-3">
          <p className="mb-4 text-sm text-muted-foreground">Your key is ready. Copy and store it now: it is shown only here and cannot be recovered after leaving this page.</p>
          <CopyExample command={mint.data} />
          <p className="mt-3 text-xs text-muted-foreground">Send it as the <code>x-api-key</code> header on your requests. Keep it private.</p>
          <Link to="/connect" className="mt-4 inline-block text-sm text-primary underline underline-offset-4">Connect your agent →</Link>
        </div>}
        {mint.isError && <p role="alert" className="mt-3 text-sm text-destructive">{mint.error instanceof Error ? mint.error.message : "Network error. Please try again."}</p>}
      </section>
    </div>
  );
}