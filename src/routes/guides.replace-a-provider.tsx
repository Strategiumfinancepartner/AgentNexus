import { createFileRoute, Link } from "@tanstack/react-router";
import { runDemo } from "@/lib/demos.functions";
import { CopyCode } from "@/components/copy-code";
import { FeedbackPrompt } from "@/components/feedback-prompt";

const DEMO_SLUG = "find-alternative-when-down";
const FAILING = "sendgrid";

const PY = `import requests

def send_email(payload):
    try:
        r = requests.post("https://api.sendgrid.com/v3/mail/send", json=payload, timeout=10,
                          headers={"Authorization": "Bearer $SENDGRID_KEY"})
        r.raise_for_status()
        return r
    except requests.RequestException as err:
        # 1. The provider failed. Ask Agent Nexus once, not in a loop.
        alts = requests.get("https://agentnexus.app/api/public/discover",
                            params={"need": "sendgrid is down", "category": "api", "limit": 4},
                            timeout=15).json()["matches"]
        # 2. Keep providers that are up now and that you hold credentials for.
        usable = [m for m in alts if m["current_health"]["status"] == "up"
                  and m["call"]["auth_mode"] in MY_CREDENTIALS]
        if not usable:
            raise err  # nothing safe to switch to: surface the original error
        # 3. Prefer the strongest history, then call that provider DIRECTLY.
        best = max(usable, key=lambda m: m["trust"]["reliability_score"] or 0)
        return call_provider(best["call"], payload)`;

const TS = `async function sendEmail(payload: unknown) {
  try {
    return await callSendgrid(payload);
  } catch (err) {
    const res = await fetch("https://agentnexus.app/api/public/discover?" +
      new URLSearchParams({ need: "sendgrid is down", category: "api", limit: "4" }));
    const { matches } = await res.json();
    const usable = matches.filter((m: any) =>
      m.current_health.status === "up" && MY_CREDENTIALS.includes(m.call.auth_mode));
    if (!usable.length) throw err;
    usable.sort((a: any, b: any) => (b.trust.reliability_score ?? 0) - (a.trust.reliability_score ?? 0));
    return callProvider(usable[0].call, payload); // direct call, Agent Nexus is not a proxy
  }
}`;

const MCP = `{
  "method": "tools/call",
  "params": {
    "name": "discover_capabilities",
    "arguments": { "need": "sendgrid is down", "category": "api", "limit": 4 }
  }
}`;

export const Route = createFileRoute("/guides/replace-a-provider")({
  loader: () => runDemo({ data: { slug: DEMO_SLUG } }),
  head: () => {
    const t = "Replace a failing API provider with Agent Nexus | Agent Nexus";
    const d = "Live walkthrough: an agent's provider fails, it asks Agent Nexus discover for alternatives, compares health and auth, and continues with a direct call.";
    return {
      meta: [
        { title: t },
        { name: "description", content: d },
        { property: "og:title", content: t },
        { property: "og:description", content: d },
        { property: "og:type", content: "article" },
        { name: "twitter:card", content: "summary" },
      ],
      links: [{ rel: "canonical", href: "https://agentnexus.app/guides/replace-a-provider" }],
    };
  },
  errorComponent: () => <main className="p-16 text-foreground">The live registry is unavailable right now. Please retry shortly.</main>,
  notFoundComponent: () => <main className="p-16 text-foreground">Not found.</main>,
  component: Page,
});

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="mt-10">
      <h2 className="text-xl font-medium"><span className="font-mono text-primary">{n}.</span> {title}</h2>
      <div className="mt-2 text-muted-foreground">{children}</div>
    </section>
  );
}

function Page() {
  const live = Route.useLoaderData();
  const matches: any[] = live?.result?.matches ?? [];
  const up = matches.filter((m) => m.current_health?.status === "up");
  const best = [...up].sort((a, b) => (b.trust?.reliability_score ?? 0) - (a.trust?.reliability_score ?? 0))[0];
  return (
    <main className="mx-auto min-h-screen max-w-4xl px-6 py-16 text-foreground">
      <Link to="/demos" className="font-mono text-xs text-muted-foreground hover:text-foreground">← All demos</Link>
      <p className="mt-6 font-mono text-[11px] uppercase tracking-[0.28em] text-primary">Developer guide</p>
      <h1 className="mt-3 text-4xl font-semibold tracking-tight">Replace a failing provider</h1>
      <p className="mt-4 text-muted-foreground">
        A real walkthrough on live registry data. The failure in step 1 is a scenario: Agent Nexus did not call {FAILING} or any provider for this page. Health values come from our latest stored probes.
      </p>

      <Step n={1} title="The agent's provider fails">
        <p>The agent sends email through SendGrid and gets a 5xx, a timeout or a quota error. Retrying the same call will not finish the task.</p>
      </Step>

      <Step n={2} title="It asks Agent Nexus once, with discover">
        <p>Phrasing like "X is down" or "alternative to X" excludes the failing service and searches by its capabilities.</p>
        <CopyCode language="MCP tools/call" code={MCP} />
        <CopyCode language="curl" code={`curl -s "https://agentnexus.app/api/public/discover?need=sendgrid+is+down&category=api&limit=4"`} />
      </Step>

      <Step n={3} title="Agent Nexus returns alternatives (live result)">
        <p className="font-mono text-xs">Computed {live?.fetchedAt ? new Date(live.fetchedAt).toUTCString() : "n/a"} · {live?.result?.count ?? 0} match(es){live?.result?.coverage ? ` · coverage ${live.result.coverage}` : ""}</p>
        {live?.error && <p className="mt-2 text-destructive">{live.error}</p>}
      </Step>

      <Step n={4} title="It compares what each provider offers">
        <div className="mt-2 overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-left text-sm">
            <thead className="bg-card font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
              <tr><th className="px-3 py-2">Provider</th><th className="px-3 py-2">Health now</th><th className="px-3 py-2">Reliability</th><th className="px-3 py-2">Auth</th><th className="px-3 py-2">Rate limit</th></tr>
            </thead>
            <tbody>
              {matches.length === 0 && <tr><td colSpan={5} className="px-3 py-3">No alternative in the registry right now. The agent should surface the original error.</td></tr>}
              {matches.map((m) => (
                <tr key={m.slug} className="border-t border-border align-top text-foreground">
                  <td className="px-3 py-2"><Link to="/registry/$slug" params={{ slug: m.slug }} className="font-medium hover:underline">{m.name}</Link><div className="break-all font-mono text-xs text-muted-foreground">{String(m.call?.endpoint ?? "")}</div></td>
                  <td className="px-3 py-2 font-mono">{m.current_health?.status}</td>
                  <td className="px-3 py-2 font-mono">{m.trust?.reliability_score ?? "n/a"}</td>
                  <td className="px-3 py-2 font-mono text-xs">{String(m.call?.auth_mode ?? "")}</td>
                  <td className="px-3 py-2 text-xs">{String(m.call?.rate_limit ?? "n/a")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3">Rule: keep providers that are up now and whose auth the agent can satisfy, then prefer the strongest history.</p>
      </Step>

      <Step n={5} title="It continues with the alternative, directly">
        {best ? (
          <p>On today's data the agent would pick <Link to="/registry/$slug" params={{ slug: best.slug }} className="text-primary">{best.name}</Link> and call <span className="break-all font-mono text-xs">{String(best.call?.endpoint ?? "")}</span> itself, with its own credentials. Agent Nexus is not a proxy and does not guarantee the call succeeds.</p>
        ) : (
          <p>No match is up right now, so the agent should stop and report the original failure instead of guessing.</p>
        )}
      </Step>

      <h2 className="mt-14 text-2xl font-medium">Copy into your code</h2>
      <CopyCode language="python" code={PY} />
      <CopyCode language="typescript" code={TS} />
      <p className="text-sm text-muted-foreground">
        Want your agent to do this on its own? Add the permanent instructions from your <Link to="/guides/connect" className="text-primary">client's guide</Link>. Questions or ideas: <Link to="/beta" className="text-primary">join the beta</Link>.
      </p>
      <FeedbackPrompt context="replace-a-provider" />
    </main>
  );
}
