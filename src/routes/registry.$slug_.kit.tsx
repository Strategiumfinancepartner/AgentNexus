import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { getPublicEntry, type PublicEntryDetail } from "@/lib/public-registry.functions";
import { CopyCode } from "@/components/copy-code";

const ORIGIN = "https://agentnexus.app";

export const Route = createFileRoute("/registry/$slug_/kit")({
  loader: async ({ params }) => {
    if (!/^[a-z0-9-]{1,80}$/.test(params.slug)) throw notFound();
    const r = await getPublicEntry({ data: { slug: params.slug } });
    if (!r || "redirectTo" in r) throw notFound();
    return r as PublicEntryDetail;
  },
  head: ({ loaderData }) => {
    const name = loaderData?.name ?? "Publisher";
    const t = `${name} publisher kit | Agent Nexus`;
    const d = `README paragraph and integration examples to share the ${name} listing on Agent Nexus.`;
    return {
      meta: [
        { title: t },
        { name: "description", content: d },
        { name: "robots", content: "noindex" },
        { property: "og:title", content: t },
        { property: "og:description", content: d },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary" },
      ],
    };
  },
  errorComponent: () => <main className="p-16 text-foreground">Kit unavailable right now.</main>,
  notFoundComponent: () => <main className="p-16 text-foreground">Listing not found. <Link to="/explore" className="underline">Browse the registry</Link></main>,
  component: Kit,
});

/** A short search phrase from the summary, cut at a word boundary, never mid-word. */
function shortNeed(summary: string): string {
  const first = (summary.split(/[.;:!?]/)[0] ?? summary).trim();
  if (first.length <= 90) return first;
  const cut = first.slice(0, 90);
  const end = cut.lastIndexOf(" ");
  return (end > 20 ? cut.slice(0, end) : cut).replace(/[,\s]+(and|or|to|with|for|the|a|an|of|in)?$/i, "");
}

function Kit() {
  const e = Route.useLoaderData();
  const url = `${ORIGIN}/registry/${e.slug}`;
  const need = e.capabilities[0] ?? shortNeed(e.summary);
  const readme = `## Find ${e.name} on Agent Nexus

${e.name} is listed on [Agent Nexus](${url}), an independent registry that AI agents use to discover, verify and replace external services. The listing shows live health checks, auth mode and a tested call example, so agents can check ${e.name} before calling it.

Live status: ${url}`;
  const mcp = `{
  "method": "tools/call",
  "params": { "name": "get_entry", "arguments": { "slug": "${e.slug}" } }
}`;
  const http = `curl -s "${ORIGIN}/api/public/discover?need=${encodeURIComponent(need)}&category=${e.category}"`;
  const post = `${e.name} is now discoverable by AI agents on Agent Nexus, with live health checks and a tested call example: ${url}
Connect your agent (Claude Code, Cursor, Codex, OpenCode) to https://agentnexus.app/mcp and ask it to find "${need}".`;
  return (
    <main className="mx-auto min-h-screen max-w-3xl px-6 py-16 text-foreground">
      <Link to="/registry/$slug" params={{ slug: e.slug }} className="font-mono text-xs text-muted-foreground hover:text-foreground">← {e.name} listing</Link>
      <p className="mt-6 font-mono text-[11px] uppercase tracking-[0.28em] text-primary">Publisher kit</p>
      <h1 className="mt-3 text-4xl font-medium tracking-tight">Share {e.name} with agent developers</h1>

      <h2 className="mt-10 text-xl font-medium">Your listing</h2>
      <CopyCode language="link" code={url} />

      <h2 className="mt-8 text-xl font-medium">What Agent Nexus is</h2>
      <p className="mt-2 text-muted-foreground">An independent infrastructure layer for discovering, verifying and trusting the services AI agents use. Agents search by need, read live health and auth, and call your service directly. {e.checks_total > 0 ? `${e.name} has ${e.checks_total} live checks recorded.` : ""}</p>

      <h2 className="mt-8 text-xl font-medium">README / docs paragraph</h2>
      <CopyCode language="markdown" code={readme} />

      <h2 className="mt-8 text-xl font-medium">Integration examples</h2>
      <p className="mt-2 text-sm text-muted-foreground">How an agent finds or checks your listing:</p>
      <CopyCode language="MCP tools/call" code={mcp} />
      <CopyCode language="curl" code={http} />

      <h2 className="mt-8 text-xl font-medium">Share with your community</h2>
      <p className="mt-2 text-sm text-muted-foreground">Post it on X, Discord, your changelog or newsletter:</p>
      <CopyCode language="post" code={post} />

      <p className="mt-10 text-sm text-muted-foreground">Want to see who finds you? Publishers get agent-attention reports and alerts on the <Link to="/pricing" className="text-primary">Publisher plan</Link>.</p>
    </main>
  );
}
