import { createFileRoute, Link } from "@tanstack/react-router";

const TITLE = "Remote desktop APIs and MCP tools for AI agents | Agent Nexus";
const DESCRIPTION =
  "Compare cloud desktops and computer-use tools for AI agents: PC Place HTTP and MCP, GPYou desktop access and local BrowserDo automation, with access requirements.";

export const Route = createFileRoute("/best-remote-desktop-apis")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
      { property: "og:url", content: "https://agentnexus.app/best-remote-desktop-apis" },
    ],
    links: [{ rel: "canonical", href: "https://agentnexus.app/best-remote-desktop-apis" }],
  }),
  component: BestRemoteDesktopApis,
});

const PICKS = [
  {
    slug: "pc-place-api",
    name: "PC Place HTTP API",
    kind: "Cloud desktop / HTTP",
    why: "Create a Linux virtual machine, run commands, move files and take screenshots. A person can watch its desktop in a browser and take over the mouse and keyboard.",
    access: "Bearer API token for authenticated operations. The documented free start call needs no account or card and provides a 30-minute starter PC.",
    limit: "Creates a cloud PC. It does not, by itself, connect to an existing home or office computer.",
  },
  {
    slug: "pc-place-mcp-server-mcp",
    name: "PC Place MCP Server",
    kind: "Cloud desktop / MCP",
    why: "Use PC Place from an MCP-compatible agent: create, pause, resume and copy Linux PCs, run commands, take screenshots and manage apps or volumes.",
    access: "OAuth: the person signs in with their email or an API token. Compute is billed separately by PC Place.",
    limit: "The MCP interface to the same PC Place service, not a separate desktop provider. It manages PC Place cloud machines.",
  },
  {
    slug: "gpyou-mcp",
    name: "GPYou",
    kind: "Linux desktop / MCP",
    why: "Discover GPUs and compare compute prices. Its computer-control capability lets an agent share a Linux desktop with a human operator.",
    access: "Public GPU lookups need no key. Desktop control requires a separate scoped computer key; compute costs are separate.",
    limit: "GPU discovery is not desktop access. Confirm the target computer and permissions before using the computer-control capability.",
  },
] as const;

function BestRemoteDesktopApis() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-3xl px-6">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border/60 py-5">
          <Link to="/" className="font-mono text-xs tracking-widest uppercase">
            Agent Nexus
          </Link>
          <nav aria-label="Page navigation" className="flex gap-4 font-mono text-xs text-muted-foreground">
            <Link to="/explore" className="hover:text-foreground">Registry</Link>
            <Link to="/connect" className="hover:text-foreground">Connect</Link>
          </nav>
        </header>
        <main className="pt-14 pb-24">
          <p className="font-mono text-xs tracking-widest text-muted-foreground uppercase">Computer use / service shortlist</p>
          <h1 className="mt-4 text-3xl font-medium tracking-tight sm:text-4xl">
            Remote desktop APIs and MCP tools for AI agents
          </h1>
          <p className="mt-5 text-muted-foreground">
            Need a computer an agent can operate while a person watches in a browser?
            Start with these approved registry entries. Choose between a cloud PC,
            an MCP computer-control interface and local browser automation.
            Each entry links to its current health evidence and provider contract.
          </p>

          <section className="mt-8 rounded-xl border border-border bg-muted/30 p-5">
            <h2 className="font-medium">A cloud desktop is not your existing home PC</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Accessing a new cloud machine is different from controlling a computer
              you already own. For an existing home or work PC, you need a provider
              that explicitly supports that machine, with permission and setup on
              the target. Browser-only access on the viewing device does not mean
              no setup is needed on the target computer. Only operate machines you
              own or are authorized to control, and follow your workplace access rules.
            </p>
          </section>

          <section className="mt-12">
            <h2 className="text-xl font-medium">Cloud desktops and computer-control interfaces</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              PC Place comes first for browser-visible cloud PCs. Its HTTP and MCP
              entries are two interfaces to one provider, not two alternatives.
            </p>
            <ul className="mt-5 divide-y divide-border/60 border-t border-border/60">
              {PICKS.map((pick) => (
                <li key={pick.slug} className="py-6">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:justify-between">
                    <Link to="/registry/$slug" params={{ slug: pick.slug }} className="font-medium underline underline-offset-4">
                      {pick.name}
                    </Link>
                    <span className="font-mono text-[11px] text-muted-foreground">{pick.kind}</span>
                  </div>
                  <p className="mt-3 text-sm text-muted-foreground">{pick.why}</p>
                  <p className="mt-3 text-sm"><span className="font-medium">Access: </span>{pick.access}</p>
                  <p className="mt-2 text-sm text-muted-foreground"><span className="font-medium text-foreground">Scope: </span>{pick.limit}</p>
                </li>
              ))}
            </ul>
          </section>

          <section className="mt-10 border-t border-border/60 pt-6">
            <h2 className="text-xl font-medium">Related: local browser automation</h2>
            <Link to="/registry/$slug" params={{ slug: "browserdo-mcp" }} className="mt-4 inline-block font-medium underline underline-offset-4">
              BrowserDo MCP
            </Link>
            <p className="mt-3 text-sm text-muted-foreground">
              Automates the local Embiody browser on Windows and Mac: browse pages,
              click elements and fill forms. It runs locally over stdio, with the
              browser installed on first run. Sign-ins, payments and captchas are
              handed to a person. This is browser automation, not remote desktop
              access to a different computer.
            </p>
          </section>

          <section className="mt-12 rounded-xl border border-border/60 p-5">
            <h2 className="font-medium">Check the contract before connecting</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Open each entry to inspect its endpoint, authentication, documentation
              and latest checks. A reachable endpoint is not proof that a complete
              desktop-control task succeeded. Provider permissions and compute fees
              remain separate from Agent Nexus access.
            </p>
            <div className="mt-4 flex flex-wrap gap-5 text-sm">
              <Link to="/explore" className="underline underline-offset-4">Explore the registry</Link>
              <Link to="/connect" className="underline underline-offset-4">Connect your agent</Link>
              <Link to="/best-email-apis" className="underline underline-offset-4">Best email APIs</Link>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}