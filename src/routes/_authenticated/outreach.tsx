import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { listOutreachTargets } from "@/lib/outreach.functions";
import { mailtoHref, outreachDraft } from "@/lib/outreach";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/outreach")({
  head: () => ({
    meta: [
      { title: "Publisher outreach | Agent Nexus" },
      { name: "description", content: "Admin list of publishers with their kit and contact." },
      { property: "og:title", content: "Publisher outreach | Agent Nexus" },
      { property: "og:description", content: "Admin list of publishers with their kit and contact." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: OutreachPage,
});

function OutreachPage() {
  const fetchRows = useServerFn(listOutreachTargets);
  const q = useQuery({ queryKey: ["outreach"], queryFn: () => fetchRows() });
  const [filter, setFilter] = useState("");
  const rows = (q.data ?? []).filter((r) => {
    const f = filter.toLowerCase();
    return !f || r.name.toLowerCase().includes(f) || r.slug.includes(f) || r.emails.some((e) => e.includes(f));
  });
  return (
    <AppShell>
      <main className="mx-auto max-w-6xl px-6 py-10">
        <h1 className="text-2xl font-medium">Publisher outreach</h1>
        <p className="mt-2 text-sm text-muted-foreground">Approved listings with a known contact. "Draft email" opens your own mail app with a prefilled message; nothing is sent from here.</p>
        <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filter by name, slug or email" aria-label="Filter publishers" className="mt-6 w-full max-w-sm rounded-md border border-border bg-background px-3 py-2 text-sm" />
        {q.isLoading && <p className="mt-6 text-sm text-muted-foreground">Loading…</p>}
        {q.error && <p className="mt-6 text-sm text-destructive">Admins only.</p>}
        {q.data && <p className="mt-4 text-xs text-muted-foreground">{rows.length} of {q.data.length} publishers</p>}
        <ul className="mt-4 divide-y divide-border rounded-lg border border-border">
          {rows.map((r) => {
            const d = outreachDraft(r.name, r.slug);
            return (
              <li key={r.slug} className="grid gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                <div className="min-w-0">
                  <p className="truncate font-medium">{r.name} <span className="font-mono text-xs text-muted-foreground">{r.category}</span></p>
                  <p className="break-all text-sm text-muted-foreground">{r.emails.join(", ")}</p>
                  <p className="text-xs text-muted-foreground">Listed {r.created_at.slice(0, 10)}{r.docs_url && <> · <a href={r.docs_url} target="_blank" rel="noreferrer" className="hover:underline">docs</a></>}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button asChild size="sm" variant="outline"><Link to="/registry/$slug" params={{ slug: r.slug }}>Listing</Link></Button>
                  <Button asChild size="sm" variant="outline"><Link to="/registry/$slug/kit" params={{ slug: r.slug }}>Kit</Link></Button>
                  <Button size="sm" variant="outline" onClick={() => { void navigator.clipboard.writeText(r.emails.join(", ")); toast.success("Email copied"); }}>Copy email</Button>
                  <Button asChild size="sm"><a href={mailtoHref(r.emails, d.subject, d.body)}>Draft email</a></Button>
                </div>
              </li>
            );
          })}
        </ul>
      </main>
    </AppShell>
  );
}
