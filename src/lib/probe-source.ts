/**
 * Hosts whose operators asked for an explicit marker on our automated probes,
 * because their platform rewrites the user-agent before it reaches their backend.
 * Only monitoring requests carry it; listings and direct client connections do not.
 */
const MONITOR_MARKER_HOSTS: Record<string, Record<string, string>> = {
  "rustbeltbakehouse.com": { "x-agentgate-source": "agentnexus-monitor" },
};

export function monitorSourceHeaders(url: string): Record<string, string> {
  let host: string;
  try { host = new URL(url).hostname.toLowerCase(); } catch { return {}; }
  const bare = host.startsWith("www.") ? host.slice(4) : host;
  return MONITOR_MARKER_HOSTS[bare] ?? {};
}
