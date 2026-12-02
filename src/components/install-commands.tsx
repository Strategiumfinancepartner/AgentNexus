import { Link } from "@tanstack/react-router";
import { CopyExample } from "@/components/copy-example";

const MCP = "https://agentnexus.app/api/public/mcp";
const COMMANDS = [
  ["Any MCP client (server URL)", MCP],
  ["Claude Code", `claude mcp add --transport http agent-nexus ${MCP}`],
  ["Codex", `codex mcp add agent-nexus --url ${MCP}`],
  ["Cursor / OpenCode / others (JSON config)", `{"mcpServers":{"agent-nexus":{"url":"${MCP}"}}}`],
  ["Plain HTTP (no MCP)", `curl "https://agentnexus.app/api/public/discover?need=send%20email"`],
] as const;

export function InstallCommands({ from, refTag }: { from?: string; refTag: string }) {
  return (
    <>
      <div className="mt-4 space-y-3">
        {COMMANDS.map(([label, cmd]) => (
          <div key={label}>
            <p className="mb-1 text-xs text-muted-foreground">{label}</p>
            <CopyExample command={cmd} />
          </div>
        ))}
      </div>
      <p className="mt-4 text-sm text-muted-foreground">
        Need more? A{" "}
        <Link to="/free-key" search={from ? { ref: refTag, from } : { ref: refTag }} className="text-primary underline underline-offset-4">
          free key gives 1,000 calls per day
        </Link>
        , optional and created in one step.
      </p>
    </>
  );
}
