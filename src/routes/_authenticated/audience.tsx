import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getMyAccess } from "@/lib/registry.functions";
import { getAudience, getSegments } from "@/lib/audience.functions";
import { INSTALLATION_DEFINITIONS } from "@/lib/installations";
import { latestOf } from "@/lib/segments";
import { AppShell } from "@/components/app-shell";
import { ctaKeyFunnel } from "@/lib/entry-cta";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const Route = createFileRoute("/_authenticated/audience")({
  head: () => ({
    meta: [
      { title: "Audience — Agent Nexus (agentnexus.app)" },
      {
        name: "description",
        content:
          "Who signed up, who signed in recently, and which agents called /mcp, /llms.txt and the public registry APIs.",
      },
      { property: "og:title", content: "Audience — Agent Nexus (agentnexus.app)" },
      {
        property: "og:description",
        content: "Members, sign-ins and machine traffic per entry point.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AudiencePage,
});

function when(value: string | null): string {
  if (!value) return "never";
  const diff = Date.now() - Date.parse(value);
  const mins = Math.round(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border border-border/60 bg-card/40 px-4 py-3">
      <div className="font-mono text-2xl">{value}</div>
      <div className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
        {label}
      </div>
    </div>
  );
}

function Section({ title, hint, children }: { title: string; hint: string; children: React.ReactNode }) {
  return (
    <section className="mt-6">
      <h2 className="font-mono text-[11px] uppercase tracking-[0.28em] text-muted-foreground">
        {title}
      </h2>
      <p className="mt-2 text-xs text-muted-foreground">{hint}</p>
      <div className="mt-4 overflow-x-auto rounded-lg border border-border/60">{children}</div>
    </section>
  );
}

function PlanBadge({ plan }: { plan: "Free" | "Agent Pro" | "Publisher" }) {
  const tone =
    plan === "Publisher"
      ? "border-primary/50 text-primary"
      : plan === "Agent Pro"
        ? "border-accent/50 text-accent-foreground"
        : "border-border/60 text-muted-foreground";
  return (
    <span
      className={`inline-block rounded border px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest ${tone}`}
    >
      {plan}
    </span>
  );
}

function AudiencePage() {
  const fetchAccess = useServerFn(getMyAccess);
  const fetchAudience = useServerFn(getAudience);

  const access = useQuery({ queryKey: ["access"], queryFn: () => fetchAccess() });
  const audience = useQuery({
    queryKey: ["audience"],
    queryFn: () => fetchAudience(),
    enabled: access.data?.isReviewer === true,
  });

  const isReviewer = access.data?.isReviewer === true;
  const data = audience.data;

  return (
    <AppShell isAdmin={isReviewer} hasSubscription={access.data?.hasSubscription ?? false}>
      <main className="py-10">
        <h1 className="font-mono text-xs uppercase tracking-[0.28em] text-muted-foreground">
          Audience
        </h1>
        <p className="mt-3 max-w-xl text-sm text-muted-foreground">
          Members and machine traffic over the last 30 days. Callers are identified by API key when
          they send one, otherwise by a one-way hash of their IP — raw addresses are never stored.
        </p>

        {!isReviewer && access.isFetched && (
          <p className="mt-8 font-mono text-xs text-destructive">Reviewer access required.</p>
        )}

        {audience.isLoading && isReviewer && (
          <p className="mt-8 font-mono text-xs text-muted-foreground">Loading…</p>
        )}

        {data && (
          <>
            <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3">
              <Stat label="Members" value={data.totals.members} />
              <Stat label="Signups 7d" value={data.totals.signupsLast7d} />
              <Stat label="Signed in 7d" value={data.totals.activeLast7d} />
              <Stat label="Calls 24h" value={data.totals.hitsLast24h} />
              <Stat label="MCP calls 24h" value={data.totals.mcpCalls24h} />
              <Stat label="MCP without key 24h" value={data.totals.anonMcpCalls24h} />
              <Stat label="MCP with key 24h" value={data.totals.keyedMcpCalls24h} />
              <Stat label="Calls 30d" value={data.totals.hits30d} />
              <Stat label="Distinct callers" value={data.totals.distinctCallers} />
            </div>

            <div className="mt-3 rounded-lg border border-border bg-card/60 p-4">
              <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                Total calls since launch
              </p>
              <p className="mt-1 font-mono text-3xl font-semibold text-foreground">
                {data.totals.hitsAllTime.toLocaleString("en-US")}
              </p>
              {data.totals.firstCallAt && (
                <p className="mt-1 font-mono text-[10px] text-muted-foreground">
                  since {new Date(data.totals.firstCallAt).toISOString().slice(0, 16).replace("T", " ")} UTC
                </p>
              )}
            </div>

            <Tabs defaultValue="entry-points" className="mt-8">
              <TabsList className="flex w-full flex-wrap justify-start gap-1 bg-card/60">
                <TabsTrigger className="font-mono text-[11px] uppercase tracking-widest" value="entry-points">
                  Entry points
                </TabsTrigger>
                <TabsTrigger className="font-mono text-[11px] uppercase tracking-widest" value="installations">
                  Installations
                </TabsTrigger>
                <TabsTrigger className="font-mono text-[11px] uppercase tracking-widest" value="funnel">
                  Funnel
                </TabsTrigger>
                <TabsTrigger className="font-mono text-[11px] uppercase tracking-widest" value="segments">
                  Segments
                </TabsTrigger>
                <TabsTrigger className="font-mono text-[11px] uppercase tracking-widest" value="members">
                  Members
                </TabsTrigger>
                <TabsTrigger className="font-mono text-[11px] uppercase tracking-widest" value="keys">
                  Keys
                </TabsTrigger>
                <TabsTrigger className="font-mono text-[11px] uppercase tracking-widest" value="top-callers">
                  Top callers
                </TabsTrigger>
                <TabsTrigger className="font-mono text-[11px] uppercase tracking-widest" value="mcp-activity">
                  MCP activity
                </TabsTrigger>
                <TabsTrigger className="font-mono text-[11px] uppercase tracking-widest" value="recent-calls">
                  Recent calls
                </TabsTrigger>
              </TabsList>

              <TabsContent value="entry-points">
            <Section
              title="Entry points"
              hint="Which machine-facing surface agents actually hit: /mcp, /llms.txt, the public APIs and the manifests."
            >
              <table className="w-full text-left font-mono text-xs">
                <thead className="bg-card/60 text-[10px] uppercase tracking-widest text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2">Surface</th>
                    <th className="px-3 py-2">Calls</th>
                    <th className="px-3 py-2">Callers</th>
                    <th className="px-3 py-2">Last</th>
                  </tr>
                </thead>
                <tbody>
                  {data.surfaces.length === 0 && (
                    <tr>
                      <td className="px-3 py-3 text-muted-foreground" colSpan={4}>
                        No machine traffic recorded yet.
                      </td>
                    </tr>
                  )}
                  {data.surfaces.map((s) => (
                    <tr key={s.surface} className="border-t border-border/40">
                      <td className="px-3 py-2">{s.surface}</td>
                      <td className="px-3 py-2">{s.hits}</td>
                      <td className="px-3 py-2">{s.callers}</td>
                      <td className="px-3 py-2 text-muted-foreground">{when(s.lastSeen)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Section>
              </TabsContent>

              <TabsContent value="installations">
                <InstallationsPanel />
              </TabsContent>

              <TabsContent value="funnel">
                <FunnelPanel />
              </TabsContent>

              <TabsContent value="segments">
                <SegmentsPanel />
              </TabsContent>

              <TabsContent value="members">
            <Section
              title="Members"
              hint="Everyone who created an account, their plan, when they signed up and when they last signed in."
            >
              <table className="w-full text-left font-mono text-xs">
                <thead className="bg-card/60 text-[10px] uppercase tracking-widest text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2">Email</th>
                    <th className="px-3 py-2">Plan</th>
                    <th className="px-3 py-2">Signed up</th>
                    <th className="px-3 py-2">Last sign-in</th>
                    <th className="px-3 py-2">Keys</th>
                    <th className="px-3 py-2">Entries</th>
                    <th className="px-3 py-2">Roles</th>
                  </tr>
                </thead>
                <tbody>
                  {data.members.map((m) => (
                    <tr key={m.email} className="border-t border-border/40">
                      <td className="px-3 py-2">{m.email}</td>
                      <td className="px-3 py-2">
                        <PlanBadge plan={m.plan} />
                      </td>
                      <td className="px-3 py-2 text-muted-foreground">{when(m.createdAt)}</td>
                      <td className="px-3 py-2 text-muted-foreground">{when(m.lastSignInAt)}</td>
                      <td className="px-3 py-2">{m.keys}</td>
                      <td className="px-3 py-2">{m.submissions}</td>
                      <td className="px-3 py-2 text-muted-foreground">
                        {m.roles.join(", ") || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Section>
              </TabsContent>

              <TabsContent value="keys">
            <CtaConversionPanel keys={data.keys} />
            <Section
              title="API keys"
              hint="Every key ever issued. No key = 100 calls/day (anonymous). Free key = 1 000/day. Agent Pro key = 50 000/day."
            >
              <div className="mb-3 flex flex-wrap gap-2 font-mono text-[11px]">
                <span className="rounded border border-border px-2 py-1 text-muted-foreground">
                  100/day · no key · {data.totals.anonMcpCalls24h} MCP calls 24h
                </span>
                <span className="rounded border border-primary/40 px-2 py-1 text-primary">
                  1K/day · {data.keys.filter((k) => !k.revoked && k.quota === 1_000).length} keys
                </span>
                <span className="rounded border border-accent px-2 py-1 text-accent-foreground bg-accent/30">
                  50K/day · {data.keys.filter((k) => !k.revoked && k.quota === 50_000).length} keys
                </span>
              </div>
              <table className="w-full text-left font-mono text-xs">
                <thead className="bg-card/60 text-[10px] uppercase tracking-widest text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2">Key</th>
                    <th className="px-3 py-2">Quota</th>
                    <th className="px-3 py-2">Type</th>
                    <th className="px-3 py-2">Label</th>
                    <th className="px-3 py-2">Owner</th>
                    <th className="px-3 py-2">Created</th>
                    <th className="px-3 py-2">Calls 30d</th>
                    <th className="px-3 py-2">Last call</th>
                    <th className="px-3 py-2">State</th>
                  </tr>
                </thead>
                <tbody>
                  {data.keys.length === 0 && (
                    <tr>
                      <td className="px-3 py-3 text-muted-foreground" colSpan={9}>
                        No key issued yet.
                      </td>
                    </tr>
                  )}
                  {data.keys.map((k) => (
                    <tr key={k.keyId} className="border-t border-border/40">
                      <td className="px-3 py-2">{k.prefix}</td>
                      <td className="px-3 py-2">
                        <span
                          className={
                            k.quota === 50_000
                              ? "rounded bg-primary px-1.5 py-0.5 text-[10px] font-semibold text-primary-foreground"
                              : "rounded border border-primary/40 px-1.5 py-0.5 text-[10px] text-primary"
                          }
                        >
                          {k.quota === 50_000 ? "50K Pro" : "1K Free"}
                        </span>
                      </td>
                      <td className="px-3 py-2">
                        <span
                          className={
                            k.kind === "agent"
                              ? "rounded border border-primary/40 px-1.5 py-0.5 text-[10px] uppercase tracking-widest text-primary"
                              : "rounded border border-border px-1.5 py-0.5 text-[10px] uppercase tracking-widest text-muted-foreground"
                          }
                        >
                          {k.kind === "agent" ? "Agent (no signup)" : "Account"}
                        </span>
                      </td>
                      <td className="max-w-[14rem] truncate px-3 py-2">{k.label}</td>
                      <td className="px-3 py-2 text-muted-foreground">{k.owner ?? "—"}</td>
                      <td className="px-3 py-2 text-muted-foreground">{when(k.createdAt)}</td>
                      <td className="px-3 py-2">{k.calls}</td>
                      <td className="px-3 py-2 text-muted-foreground">
                        {when(latestOf(k.lastCallAt, k.lastUsedAt))}
                      </td>
                      <td className="px-3 py-2 text-muted-foreground">
                        {k.revoked ? "revoked" : k.calls > 0 || k.lastUsedAt ? "active" : "unused"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Section>
              </TabsContent>

              <TabsContent value="top-callers">
            <Section
              title="Top callers"
              hint="An agent with an API key shows the owning account. Anonymous callers show a hashed IP and their client software."
            >
              <table className="w-full text-left font-mono text-xs">
                <thead className="bg-card/60 text-[10px] uppercase tracking-widest text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2">Caller</th>
                    <th className="px-3 py-2">Tier</th>
                    <th className="px-3 py-2">Calls</th>
                    <th className="px-3 py-2">Surfaces</th>
                    <th className="px-3 py-2">Client</th>
                  </tr>
                </thead>
                <tbody>
                  {data.callers.length === 0 && (
                    <tr>
                      <td className="px-3 py-3 text-muted-foreground" colSpan={5}>
                        No callers recorded yet.
                      </td>
                    </tr>
                  )}
                  {data.callers.map((c) => (
                    <tr key={c.actor} className="border-t border-border/40">
                      <td className="px-3 py-2">
                        {c.email ?? c.actor}
                        {c.country ? (
                          <span className="ml-2 text-muted-foreground">{c.country}</span>
                        ) : null}
                      </td>
                      <td className="px-3 py-2">{c.tier}</td>
                      <td className="px-3 py-2">{c.hits}</td>
                      <td className="px-3 py-2 text-muted-foreground">
                        {c.surfaces.slice(0, 4).join(", ")}
                      </td>
                      <td className="max-w-[16rem] truncate px-3 py-2 text-muted-foreground">
                        {c.userAgent || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Section>
              </TabsContent>

              <TabsContent value="mcp-activity">
                <Section title="MCP without a key · last 24 hours" hint="Most active anonymous callers on the MCP endpoint. Counts include handshakes, not just searches; this is not quota usage or distinct people.">
                  <table className="w-full text-left font-mono text-xs">
                    <thead className="bg-card/60 text-[10px] uppercase tracking-widest text-muted-foreground">
                      <tr><th className="px-3 py-2">Caller</th><th className="px-3 py-2">Calls</th><th className="px-3 py-2">Client</th><th className="px-3 py-2">Last</th></tr>
                    </thead>
                    <tbody>
                      {data.topAnonMcp.length === 0 && <tr><td className="px-3 py-3 text-muted-foreground" colSpan={4}>No anonymous MCP calls in the last 24 hours.</td></tr>}
                      {data.topAnonMcp.map((c) => (
                        <tr key={c.actor} className="border-t border-border/40">
                          <td className="px-3 py-2 break-all">{c.actor}{c.country && <span className="ml-2 text-muted-foreground">{c.country}</span>}</td>
                          <td className="px-3 py-2">{c.hits.toLocaleString("en-US")}</td>
                          <td className="px-3 py-2 break-all text-muted-foreground">{c.userAgent || "—"}</td>
                          <td className="px-3 py-2 whitespace-nowrap text-muted-foreground">{when(c.lastSeen)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </Section>
              </TabsContent>

              <TabsContent value="recent-calls">
            <Section title="Recent calls" hint="The last 60 machine requests, newest first.">
              <table className="w-full text-left font-mono text-xs">
                <thead className="bg-card/60 text-[10px] uppercase tracking-widest text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2">When</th>
                    <th className="px-3 py-2">Surface</th>
                    <th className="px-3 py-2">Caller</th>
                    <th className="px-3 py-2">Client</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recent.length === 0 && (
                    <tr>
                      <td className="px-3 py-3 text-muted-foreground" colSpan={4}>
                        Nothing yet.
                      </td>
                    </tr>
                  )}
                  {data.recent.map((h, i) => (
                    <tr key={`${h.actor}-${h.createdAt}-${i}`} className="border-t border-border/40">
                      <td className="px-3 py-2 text-muted-foreground">{when(h.createdAt)}</td>
                      <td className="px-3 py-2">
                        {h.method} {h.surface}
                      </td>
                      <td className="px-3 py-2">{h.email ?? h.actor}</td>
                      <td className="max-w-[16rem] truncate px-3 py-2 text-muted-foreground">
                        {h.userAgent || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Section>
              </TabsContent>
            </Tabs>
          </>
        )}
      </main>
    </AppShell>
  );
}

function InstallationsPanel() {
  const fetchSegments = useServerFn(getSegments);
  const q = useQuery({ queryKey: ["segments"], queryFn: () => fetchSegments() });
  if (q.isLoading) return <p className="mt-6 font-mono text-xs text-muted-foreground">Loading installations…</p>;
  const r = q.data?.installations;
  if (!r) return <p className="mt-6 font-mono text-xs text-destructive">Could not load installations.</p>;
  const D = INSTALLATION_DEFINITIONS;
  const n = (v: number) => v.toLocaleString("en-US");
  const Card = ({ label, value, def }: { label: string; value: string; def?: string | undefined }) => (
    <div className="rounded border border-border/60 bg-card/60 p-3 font-mono text-xs">
      <div className="text-[10px] uppercase tracking-widest text-muted-foreground">{label}</div>
      <div className="text-2xl">{value}</div>
      {def && <div className="mt-1 text-muted-foreground">{def}</div>}
    </div>
  );
  const rate = (x: { eligible: number; retained: number; rate: number | null }) => (x.rate === null ? "—" : `${x.rate}% (${x.retained}/${x.eligible})`);
  return (
    <Section
      title={`Installations & retention (KPI ${r.version}, window ${r.window.start} → ${r.window.today})`}
      hint={`Definitions ${r.version} apply from ${r.reliableFrom}; earlier figures used actor-level counts and are not comparable. Cohorts start ${r.window.cohortStart} (7 quiet days required). Anonymous identity cannot be joined across IPs, so anonymous returns are a lower bound.`}
    >
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <Card label="Raw requests" value={n(r.traffic.rawRequests)} def={D["raw"]} />
        <Card label="Excluded automated" value={n(r.traffic.excludedRequests)} def={D["excluded"]} />
        <Card label="Useful actions" value={n(r.traffic.usefulRequests)} def={D["useful"]} />
        <Card label="Distinct actors" value={n(r.traffic.distinctActors)} def={`${D["actors"]} Web (browser) listing views apart: ${n(r.traffic.webListingViews)} from ${n(r.traffic.webActors)} actors.`} />
        <Card label="Installations" value={n(r.installations.total)} def={D["installations"]} />
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Card label="Confirmed / estimated / uncertain" value={`${r.installations.confirmed} / ${r.installations.estimated} / ${r.installations.uncertain}`} />
        <Card label="MCP / API (both)" value={`${r.installations.mcp} / ${r.installations.api} (${r.installations.both})`} def="Per channel; the global total counts an installation once." />
        <Card label="CLI clients" value={n(r.installations.cli)} def="Attribute of the client, overlaps MCP/API, never added." />
        <Card label="New (7 days) / recurring" value={`${r.installations.newLast7} / ${r.installations.recurring}`} def={D["recurring"]} />
      </div>
      <table className="mt-4 w-full text-left font-mono text-xs">
        <thead className="bg-card/60 text-[10px] uppercase tracking-widest text-muted-foreground">
          <tr><th className="px-3 py-2">Retention</th>{r.retention.all.map((x) => <th key={x.day} className="px-3 py-2 text-right">J+{x.day}</th>)}</tr>
        </thead>
        <tbody>
          {(["all", "confirmedOnly", "mcp", "api", "cli"] as const).map((k) => (
            <tr key={k} className="border-t border-border/40">
              <td className="px-3 py-2">{k === "all" ? "All (deduplicated)" : k === "confirmedOnly" ? "Confirmed only" : k.toUpperCase()}</td>
              {r.retention[k].map((x) => <td key={x.day} className="px-3 py-2 text-right">{rate(x)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-1 font-mono text-[11px] text-muted-foreground">{D["retention"]}</p>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <table className="w-full text-left font-mono text-xs">
          <thead className="bg-card/60 text-[10px] uppercase tracking-widest text-muted-foreground"><tr><th className="px-3 py-2">Active days</th><th className="px-3 py-2 text-right">Installations</th></tr></thead>
          <tbody>{r.activeDays.map((h) => <tr key={h.label} className="border-t border-border/40"><td className="px-3 py-2">{h.label}</td><td className="px-3 py-2 text-right">{h.n}</td></tr>)}</tbody>
        </table>
        <table className="w-full text-left font-mono text-xs">
          <thead className="bg-card/60 text-[10px] uppercase tracking-widest text-muted-foreground"><tr><th className="px-3 py-2">Excluded</th><th className="px-3 py-2 text-right">Installations</th><th className="px-3 py-2 text-right">Requests</th></tr></thead>
          <tbody>{Object.entries(r.excluded).map(([k, v]) => <tr key={k} className="border-t border-border/40"><td className="px-3 py-2">{k.replace("_", " ")}</td><td className="px-3 py-2 text-right">{n(v.installations)}</td><td className="px-3 py-2 text-right">{n(v.requests)}</td></tr>)}</tbody>
        </table>
      </div>
      <table className="mt-4 w-full text-left font-mono text-xs">
        <thead className="bg-card/60 text-[10px] uppercase tracking-widest text-muted-foreground"><tr><th className="px-3 py-2">Cohort (ISO week of first useful action)</th><th className="px-3 py-2 text-right">Size</th><th className="px-3 py-2 text-right">J+1</th><th className="px-3 py-2 text-right">J+7</th></tr></thead>
        <tbody>
          {r.cohorts.map((c) => (
            <tr key={c.week} className="border-t border-border/40">
              <td className="px-3 py-2">{c.week}</td><td className="px-3 py-2 text-right">{c.size}</td>
              <td className="px-3 py-2 text-right">{c.d1eligible ? `${c.d1}/${c.d1eligible}` : "not mature"}</td>
              <td className="px-3 py-2 text-right">{c.d7eligible ? `${c.d7}/${c.size}` : "not mature"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Section>
  );
}

function FunnelPanel() {
  const fetchSegments = useServerFn(getSegments);
  const q = useQuery({ queryKey: ["segments"], queryFn: () => fetchSegments() });
  if (q.isLoading) return <p className="mt-6 font-mono text-xs text-muted-foreground">Loading funnel…</p>;
  const f = q.data?.funnel;
  if (!f) return <p className="mt-6 font-mono text-xs text-destructive">Could not load funnel.</p>;
  const top = f.stages[0]?.count || 1;
  return (
    <Section title="Adoption funnel (30 days, external callers)" hint="Crawlers, directories/monitors and our own tests are excluded. Compare before/after each change.">
      <div className="mb-4 rounded border border-border/60 bg-card/60 p-3 font-mono text-xs">
        <div className="text-[10px] uppercase tracking-widest text-muted-foreground">Main KPI</div>
        <div className="text-2xl">{f.weeklyKpi.value}</div>
        <div className="text-muted-foreground">{f.weeklyKpi.definition}</div>
      </div>
      <table className="w-full text-left font-mono text-xs">
        <thead className="bg-card/60 text-[10px] uppercase tracking-widest text-muted-foreground">
          <tr><th className="px-3 py-2">Stage</th><th className="px-3 py-2 text-right">Callers</th><th className="px-3 py-2 text-right">% of total</th><th className="px-3 py-2">Definition</th></tr>
        </thead>
        <tbody>
          {f.stages.map((s) => (
            <tr key={s.key} className="border-t border-border/40">
              <td className="px-3 py-2">{s.label}</td>
              <td className="px-3 py-2 text-right">{s.count.toLocaleString("en-US")}</td>
              <td className="px-3 py-2 text-right">{((s.count / top) * 100).toFixed(1)}%</td>
              <td className="px-3 py-2 text-muted-foreground">{s.definition}</td>
            </tr>
          ))}
          <tr className="border-t border-border/40">
            <td className="px-3 py-2">D7 retention</td>
            <td className="px-3 py-2 text-right">{f.d7.retained}/{f.d7.eligible}</td>
            <td className="px-3 py-2 text-right">{f.d7.rate === null ? "—" : `${f.d7.rate}%`}</td>
            <td className="px-3 py-2 text-muted-foreground">{f.d7.definition}</td>
          </tr>
        </tbody>
      </table>
      <table className="mt-4 w-full text-left font-mono text-xs">
        <thead className="bg-card/60 text-[10px] uppercase tracking-widest text-muted-foreground">
          <tr><th className="px-3 py-2">Caller type</th><th className="px-3 py-2 text-right">Callers</th><th className="px-3 py-2 text-right">Searched</th><th className="px-3 py-2 text-right">Repeat 2+ days</th></tr>
        </thead>
        <tbody>
          {f.byTier.map((t) => (
            <tr key={t.tier} className="border-t border-border/40">
              <td className="px-3 py-2">{t.tier === "anonymous" ? "Anonymous (no key)" : t.tier === "identified" ? "Identified (key or account)" : "Paying"}</td>
              <td className="px-3 py-2 text-right">{t.callers}</td><td className="px-3 py-2 text-right">{t.searched}</td><td className="px-3 py-2 text-right">{t.repeat}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Section>
  );
}

function SegmentsPanel() {
  const fetchSegments = useServerFn(getSegments);
  const q = useQuery({ queryKey: ["segments"], queryFn: () => fetchSegments() });
  if (q.isLoading) return <p className="mt-6 font-mono text-xs text-muted-foreground">Loading segments…</p>;
  if (!q.data) return <p className="mt-6 font-mono text-xs text-destructive">Could not load segments.</p>;
  const cols = ["Callers", "Returning (2+ days)", "Calls", "MCP", "HTTP discovery", "Catalog reads", "Entries read", "Health", "Reports", "Submission status", "Keyed"] as const;
  return (
    <Section
      title="Traffic by segment (30 days)"
      hint={`30-day request observations · signatures do not verify people · confirmed watches: ${q.data.confirmedWatches}.`}
    >
      <table className="w-full text-left font-mono text-xs">
        <thead className="bg-card/60 text-[10px] uppercase tracking-widest text-muted-foreground">
          <tr>
            <th className="px-3 py-2">Segment</th>
            {cols.map((c) => (
              <th key={c} className="px-3 py-2 text-right">{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {q.data.rows.map((r) => (
            <tr key={r.segment} className="border-t border-border/40">
              <td className="px-3 py-2">{r.label}</td>
              {[r.callers, r.returning, r.calls, r.mcp, r.searches, r.catalog, r.entries, r.health, r.reports, r.submissionStatus, r.keyed].map((v, i) => (
                <td key={i} className="px-3 py-2 text-right">{v.toLocaleString("en-US")}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="border-t border-border/60 bg-card/40 px-3 py-2 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
        MCP actions — {q.data.mcpTrackingSince ? `measured since ${new Date(q.data.mcpTrackingSince).toISOString().slice(0, 16).replace("T", " ")} UTC` : "measurement starts with the next MCP call"} · not comparable with the Searches column above
      </div>
      <table className="w-full text-left font-mono text-xs">
        <thead className="bg-card/60 text-[10px] uppercase tracking-widest text-muted-foreground">
          <tr>
            <th className="px-3 py-2">Segment</th>
            {["Handshake calls", "Tool lists", "MCP searches", "Callers who searched", "Entries requested", "Other tools"].map((c) => (
              <th key={c} className="px-3 py-2 text-right">{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {q.data.rows.map((r) => (
            <tr key={r.segment} className="border-t border-border/40">
              <td className="px-3 py-2">{r.label}</td>
              {[r.mcpConnect, r.mcpToolsList, r.mcpSearches, r.mcpSearchers, r.mcpEntries, r.mcpOtherTools].map((v, i) => (
                <td key={i} className="px-3 py-2 text-right">{v.toLocaleString("en-US")}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="border-t border-border/60 bg-card/40 px-3 py-2 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
        Activated agents per week — distinct callers (robots and monitors excluded) who searched or opened an entry · repeated = on 2+ days that week
      </div>
      <table className="w-full text-left font-mono text-xs">
        <thead className="bg-card/60 text-[10px] uppercase tracking-widest text-muted-foreground">
          <tr>
            {["Week (Mon)", "Activated", "Repeated", "Of which AI agents"].map((c, i) => (
              <th key={c} className={`px-3 py-2 ${i ? "text-right" : ""}`}>{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {q.data.activation.map((w) => (
            <tr key={w.week} className="border-t border-border/40">
              <td className="px-3 py-2">{w.week}</td>
              {[w.activated, w.repeated, w.aiAgents].map((v, i) => (
                <td key={i} className="px-3 py-2 text-right">{v.toLocaleString("en-US")}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="border-t border-border/60 bg-card/40 px-3 py-2 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
        HTTP actions — 30 days · direct web/API calls outside MCP
      </div>
      <table className="w-full text-left font-mono text-xs">
        <thead className="bg-card/60 text-[10px] uppercase tracking-widest text-muted-foreground">
          <tr>
            <th className="px-3 py-2">Segment</th>
            {["HTTP calls", "HTTP callers", "Searches", "Callers who searched", "Entries opened", "Callers who opened", "Health checks", "Catalog reads"].map((c) => (
              <th key={c} className="px-3 py-2 text-right">{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {q.data.rows.map((r) => (
            <tr key={r.segment} className="border-t border-border/40">
              <td className="px-3 py-2">{r.label}</td>
              {[r.http, r.httpCallers, r.searches, r.httpSearchers, r.entries, r.httpEntryOpeners, r.health, r.catalog].map((v, i) => (
                <td key={i} className="px-3 py-2 text-right">{v.toLocaleString("en-US")}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="border-t border-border/60 bg-card/40 px-3 py-2 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
        Watched entries — {q.data.watches.filter((w) => w.active).length} active of {q.data.watches.length} · email watches need confirmation before any alert
      </div>
      <table className="w-full text-left font-mono text-xs">
        <thead className="bg-card/60 text-[10px] uppercase tracking-widest text-muted-foreground">
          <tr>
            {["Entry", "Channel", "Recipient", "Status", "Created", "Last state", "Last alert"].map((c) => (
              <th key={c} className="px-3 py-2">{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {q.data.watches.map((w) => (
            <tr key={w.id} className="border-t border-border/40">
              <td className="px-3 py-2">{w.name} <span className="text-muted-foreground">({w.slug})</span></td>
              <td className="px-3 py-2">{w.channel}</td>
              <td className="px-3 py-2">{w.recipient}</td>
              <td className={`px-3 py-2 ${w.active ? "text-primary" : "text-muted-foreground"}`}>{w.active ? "active" : "awaiting confirmation"}</td>
              <td className="px-3 py-2">{w.createdAt.slice(0, 10)}</td>
              <td className="px-3 py-2">{w.lastState ?? "—"}</td>
              <td className="px-3 py-2">{w.lastNotifiedAt ? w.lastNotifiedAt.slice(0, 16).replace("T", " ") : "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Section>
  );
}

function CtaConversionPanel({ keys }: { keys: { label: string; calls: number; activeDays: number }[] }) {
  const f = ctaKeyFunnel(keys);
  const rows: [string, string, string][] = [
    ["Clicks / landing visits", "not logged here", "Pages are not in the access log. Read page views of /explore?ref=entry_cta_alt, /connect?ref=entry_cta_mcp, /free-key?ref=entry_cta_key in web analytics."],
    ["Keys created from listing CTA", String(f.keysCreated), "Keys whose label carries [ref:entry_cta_key]. A creation is not adoption."],
    ["First authenticated call", String(f.firstAuthenticatedCall), "CTA keys with at least one keyed call in 30 days."],
    ["Recurring use", String(f.recurring), "CTA keys used on 2+ distinct days in 30 days."],
  ];
  return (
    <Section title="Listing CTA conversions (since launch)" hint="Separate from historical references A, B and C, which stay frozen.">
      <table className="w-full text-left font-mono text-xs">
        <tbody>
          {rows.map(([k, v, d]) => (
            <tr key={k} className="border-t border-border/40">
              <td className="px-3 py-2">{k}</td>
              <td className="px-3 py-2 text-right">{v}</td>
              <td className="px-3 py-2 text-muted-foreground">{d}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Section>
  );
}
