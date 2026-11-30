// Client-safe publisher outreach email draft. Opened in the admin's own mail client, never sent automatically.
const ORIGIN = "https://agentnexus.app";

export function outreachDraft(name: string, slug: string) {
  const subject = `Your Agent Nexus listing: ${name}`.replace(/[^\x20-\x7E]/g, "");
  const body = [
    "Hi,",
    "",
    `${name} is listed on Agent Nexus, the discovery and health layer AI agents use to find working APIs and MCP servers:`,
    `${ORIGIN}/registry/${slug}`,
    "",
    "We prepared a ready-to-use kit for you (README paragraph, MCP and API examples, a short text for your community):",
    `${ORIGIN}/registry/${slug}/kit`,
    "",
    "We are also recruiting a few beta users and publishers for direct feedback. If that sounds useful:",
    `${ORIGIN}/beta`,
    "",
    "Best,",
    "Agent Nexus / agentnexus.app",
  ].join("\n");
  return { subject, body };
}

export function mailtoHref(to: string[], subject: string, body: string) {
  return `mailto:${to.join(",")}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
