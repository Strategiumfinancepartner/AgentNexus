import { createFileRoute, Link } from "@tanstack/react-router";
import { KeyCallout } from "@/components/key-callout";
import { KeyInstallation } from "@/components/key-installation";
import type { ReactNode } from "react";
import { useState } from "react";
import {
  AGENT_EXAMPLE,
  MCP_SNIPPETS,
  NO_AUTH_SNIPPETS,
  useOrigin,
  type Snippet,
} from "@/lib/site";

export const Route = createFileRoute("/connect")({
  validateSearch: (search: Record<string, unknown>): { ref?: string; from?: string } => {
    const out: { ref?: string; from?: string } = {};
    if (typeof search["ref"] === "string" && search["ref"]) out.ref = search["ref"].slice(0, 40);
    if (typeof search["from"] === "string" && search["from"]) out.from = search["from"].slice(0, 120);
    return out;
  },
  head: () => ({
    meta: [
      { title: "Connect an agent — Agent Nexus (agentnexus.app)" },
      {
        name: "description",
        content:
          "Add Agent Nexus to Claude, Cursor, VS Code or any MCP client in one line, or call the registry anonymously over HTTP. Copy-paste config for every client.",
      },
      { property: "og:title", content: "Connect an agent to Agent Nexus (agentnexus.app)" },
      {
        property: "og:description",
        content:
          "One-line MCP install for Claude, Cursor, VS Code and Windsurf — plus a no-auth HTTP API for everything else.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:url", content: "https://agentnexus.app/connect" },
    ],
    links: [{ rel: "canonical", href: "https://agentnexus.app/connect" }],
  }),
  component: Connect,
});

function CodeBlock({ snippet, origin }: { snippet: Snippet; origin: string }) {
  const [copied, setCopied] = useState(false);
  const code = snippet.code(origin);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="rounded-xl border border-border/70 bg-card/50">
      <div className="flex items-center justify-between gap-4 border-b border-border/60 px-4 py-2.5">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{snippet.client}</p>
          <p className="truncate font-mono text-[10px] text-muted-foreground/70">
            {snippet.hint}
          </p>
        </div>
        <button
          onClick={copy}
          className="shrink-0 rounded-full border border-border px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-muted-foreground transition-colors hover:border-primary/60 hover:text-foreground"
        >
          {copied ? "copied" : "copy"}
        </button>
      </div>
      <pre className="overflow-x-auto px-4 py-3.5 font-mono text-[11.5px] leading-relaxed text-muted-foreground">
        <code>{code}</code>
      </pre>
    </div>
  );
}

function Fold({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="group border-t border-border/60 py-5">
      <summary className="flex cursor-pointer items-center justify-between gap-4 font-mono text-[11px] tracking-[0.28em] uppercase text-muted-foreground transition-colors hover:text-foreground">
        <span>{title}</span>
        <span aria-hidden className="text-primary group-open:hidden">+</span>
        <span aria-hidden className="hidden text-primary group-open:inline">−</span>
      </summary>
      <div className="pt-4 pb-4">{children}</div>
    </details>
  );
}

function Connect() {
  const origin = useOrigin();
  const [pastedKey, setPastedKey] = useState("");
  const cleanKey = pastedKey.trim().replace(/[^\w.\-]/g, "").slice(0, 200);

  return (
    <div className="relative min-h-screen overflow-hidden bg-background text-foreground">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 left-1/2 h-[32rem] w-[32rem] -translate-x-1/2 rounded-full opacity-[0.12] blur-[120px]"
        style={{ background: "var(--color-primary)" }}
      />
      <div className="relative mx-auto max-w-3xl px-6 pb-24">
        <header className="sticky top-0 z-10 -mx-6 flex items-center justify-between border-b border-border/60 bg-background/70 px-6 py-5 backdrop-blur-xl">
          <Link
            to="/"
            className="flex items-center gap-2.5 font-mono text-xs tracking-[0.12em] uppercase"
          >
            <span className="inline-block size-1.5 rounded-full bg-primary" />
            Agent Nexus.APP
          </Link>
          <div className="flex items-center gap-4 font-mono text-xs">
            <Link to="/explore" className="text-muted-foreground hover:text-foreground">
              Explore
            </Link>
            <Link to="/auth" className="text-muted-foreground hover:text-foreground">
              Sign in
            </Link>
          </div>
        </header>

        <main>
          <section className="pt-10 pb-8 sm:pt-16 sm:pb-10">
            <p className="font-mono text-[11px] tracking-[0.28em] uppercase text-primary">
              Connect
            </p>
            <h1 className="mt-5 text-3xl leading-[1.1] font-medium tracking-tight text-balance sm:text-4xl">
              Connect your agent in three steps.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground">
              Choose your tool, copy its configuration, run a first search. Searching
              needs no account: 100 calls/day without a key, 1,000 with a free key.
            </p>
          </section>

          <section className="rounded-2xl border border-primary/30 bg-primary/5 p-5 sm:p-6">
            <label className="block" htmlFor="connect-key">
              <span className="text-sm font-medium">Already have a key? Paste it to fill in your configuration.</span>
            </label>
            <input
              id="connect-key"
              type="password"
              autoComplete="off"
              value={pastedKey}
              onChange={(event) => setPastedKey(event.target.value)}
              placeholder="Your Agent Nexus key"
              className="mt-2 w-full max-w-lg rounded-xl border border-border bg-background px-3 py-3 text-sm focus:outline-2 focus:outline-primary"
            />
            <p className="mt-2 text-xs text-muted-foreground">
              It stays in this page and is only used for the test below. No key yet?{" "}
              <Link to="/free-key" className="text-primary underline underline-offset-4">Get a free key</Link>, no account, no card.
            </p>
            <div className="mt-6 border-t border-primary/20 pt-5">
              <KeyInstallation apiKey={cleanKey || null} heading="Your configuration" embedded allowAnonymousTest />
            </div>
          </section>

          <p className="mt-8 mb-3 text-sm leading-relaxed text-muted-foreground">
            A free key also lets an agent submit one service a day, reviewed by a human.
            An account is only needed to vote, track your submissions and subscribe.
          </p>

          <h2 className="mt-10 mb-4 text-lg font-medium tracking-tight">Going further</h2>

          <Fold title="Without a key, over HTTP">
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground">
              Ask the registry what can solve a need. It answers with the
              endpoint, the auth contract and a live reliability score.
            </p>
            <div className="mt-6 space-y-3">
              {NO_AUTH_SNIPPETS.map((s) => (
                <CodeBlock key={s.id} snippet={s} origin={origin} />
              ))}
            </div>
          </Fold>

          <Fold title="MCP with account sign-in, no key">
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground">
              Streamable HTTP at{" "}
              <code className="font-mono text-primary/80">{origin}/mcp</code>. Read
              tools work immediately; write tools (submit, vote, report) trigger a
              standard OAuth 2.1 consent the first time.
            </p>
            <div className="mt-6 space-y-3">
              {MCP_SNIPPETS.map((s) => (
                <CodeBlock key={s.id} snippet={s} origin={origin} />
              ))}
            </div>
          </Fold>

          <Fold title="Get a key from an agent, in one call">
            <KeyCallout compact />
          </Fold>

          <Fold title="Tools exposed over MCP">
            <ul className="mt-6 space-y-2.5 text-sm">
              {[
                ["discover_capabilities", "need → callable interfaces, with the full call contract", "read"],
                ["search_registry", "keyword lookup across every indexed interface", "read"],
                ["get_entry", "one interface, complete machine contract", "read"],
                ["list_categories", "the three layers and their counts", "read"],
                ["submit_entry", "add an interface the registry is missing", "write"],
                ["vote_entry", "signal that an interface is actually useful", "write"],
                ["report_invocation", "report what happened on a real call", "write"],
                ["list_my_submissions", "track review status of what you submitted", "write"],
              ].map(([name, desc, kind]) => (
                <li key={name} className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <code className="font-mono text-[12px] text-primary/85">{name}</code>
                  <span
                    className={`rounded-full border px-2 py-0.5 font-mono text-[9px] uppercase tracking-widest ${
                      kind === "read"
                        ? "border-border text-muted-foreground/70"
                        : "border-primary/40 text-primary/80"
                    }`}
                  >
                    {kind}
                  </span>
                  <span className="text-muted-foreground">{desc}</span>
                </li>
              ))}
            </ul>
          </Fold>

          <Fold title="A full agent loop">
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground">
              Discover an interface, read its contract, call it, then feed the
              outcome back so the next agent gets a better answer.
            </p>
            <pre className="mt-6 overflow-x-auto rounded-xl border border-border/70 bg-card/50 px-4 py-4 font-mono text-[11.5px] leading-relaxed text-muted-foreground">
              <code>{AGENT_EXAMPLE(origin)}</code>
            </pre>
            <Link to="/guides/api-fallbacks" className="mt-6 inline-block text-sm text-primary hover:underline">
              Read the API fallback walkthrough →
            </Link>
            <Link to="/guides/connect" className="mt-3 block text-sm text-primary hover:underline">
              Step-by-step guides: Muse Spark, Codex, VS Code, Gemini CLI… →
            </Link>
          </Fold>

          <Fold title="Framework packages">
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground">
              Native tools for the three most common agent frameworks. Each one
              exposes discovery, entry lookup and invocation feedback. No key
              required to start.
            </p>
            <ul className="mt-6 space-y-3 font-mono text-[12px]">
              {[
                ["pip install langchain-agent-nexus", "LangChain / LangGraph", "https://pypi.org/project/langchain-agent-nexus/"],
                ["pip install crewai-agent-nexus", "CrewAI", "https://pypi.org/project/crewai-agent-nexus/"],
                ["pip install llama-index-tools-agent-nexus", "LlamaIndex", "https://pypi.org/project/llama-index-tools-agent-nexus/"],
              ].map(([cmd, framework, url]) => (
                <li key={cmd}>
                  <a href={url} className="text-foreground hover:underline" rel="noreferrer">
                    {cmd}
                  </a>
                  <span className="text-muted-foreground/60"> — {framework}</span>
                </li>
              ))}
            </ul>
          </Fold>

          <Fold title="Signed health receipts and tutorials">
            <p className="text-sm leading-7 text-muted-foreground"><Link to="/guides/ai-quickstart" className="underline">Short tutorial for AI assistants and model-based applications</Link>: connect, discover, inspect evidence and complete a safe first task.</p>
            <p className="mt-4 text-sm leading-7 text-muted-foreground">Optional signed health receipts distinguish cached evidence, fresh observations, replay and verification errors. Evidence only, not execution authority. <Link to="/guides/health-receipts" className="underline">Receipt contract and verification</Link></p>
          </Fold>

          <Fold title="Machine surfaces">
            <ul className="mt-6 space-y-2 font-mono text-[12px]">
              {[
                ["/llms.txt", "full catalog, plain text, prompt-ready"],
                ["/agents.txt", "short directive file for autonomous agents"],
                ["/openapi.json", "OpenAPI 3.1 — GPT Actions, LangChain, n8n"],
                ["/.well-known/ai-plugin.json", "plugin manifest"],
                ["/.well-known/agent.json", "A2A agent card"],
                ["/.well-known/agent-card.json", "A2A agent card (new path)"],
                ["/server.json", "MCP registry manifest"],
                ["/.well-known/mcp.json", "endpoint discovery"],
                ["/api/public/registry", "JSON search"],
                ["/api/public/discover", "capability discovery"],
                ["/api/public/capabilities", "vocabulary index"],
                ["/api/public/entries.ndjson", "bulk catalog, one JSON per line"],
                ["/api/public/status", "30-day uptime + incident history"],
                ["/status", "public status page"],
                ["/api/public/report", "invocation feedback"],
                ["/feed.xml", "new interfaces, pollable RSS"],
                ["/sitemap.xml", "human + crawler index"],
              ].map(([path, desc]) => (
                <li key={path}>
                  <a href={path} className="text-muted-foreground hover:text-foreground">
                    {path}
                  </a>
                  <span className="text-muted-foreground/50"> — {desc}</span>
                </li>
              ))}
            </ul>
          </Fold>
        </main>
      </div>
    </div>
  );
}
