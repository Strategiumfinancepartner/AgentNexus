// Browser-safe permanent agent instructions: when (and when not) to call Agent Nexus.
export const AGENT_INSTRUCTIONS = `## Agent Nexus (service discovery)
Agent Nexus is connected as the MCP server "agent-nexus" (https://agentnexus.app/mcp).
Use it ONLY in these three situations:
1. Discover: the task needs an external API or MCP service you do not already have configured.
   Call discover_capabilities with a plain-language need, e.g. "send a transactional email".
2. Verify: you are about to rely on an unfamiliar provider. Check its listing (get_entry) for
   current health, auth mode and rate limits before writing code against it.
3. Replace: a provider you already use fails (5xx, timeouts, auth or quota errors) or hits its limits.
   Call discover_capabilities with "<provider> is down" or "alternative to <provider>",
   compare current_health, trust and auth, then call the chosen provider directly.
Do NOT call Agent Nexus for providers that already work, for every request, or in loops.
Results are advisory: Agent Nexus never calls third-party services for you.`;

export type InstructionTarget = { file: string; note: string };

/** Where each client reads persistent instructions. */
export const INSTRUCTION_TARGETS: Record<string, InstructionTarget> = {
  "claude-code": { file: "CLAUDE.md", note: "Add to CLAUDE.md at the project root (or ~/.claude/CLAUDE.md for all projects)." },
  opencode: { file: "AGENTS.md", note: "Add to AGENTS.md at the project root (or ~/.config/opencode/AGENTS.md globally)." },
  codex: { file: "AGENTS.md", note: "Add to AGENTS.md at the project root (or ~/.codex/AGENTS.md globally)." },
  cursor: { file: ".cursor/rules/agent-nexus.mdc", note: "Save as a project rule in .cursor/rules/agent-nexus.mdc with alwaysApply: true." },
};

export function instructionsFor(slug: string): string {
  if (slug === "cursor") {
    return `---\ndescription: When to use Agent Nexus for external services\nalwaysApply: true\n---\n\n${AGENT_INSTRUCTIONS}`;
  }
  return AGENT_INSTRUCTIONS;
}
