export function shouldCreateFirstKey(keyCount: number, loading: boolean, awaitingPayment: boolean): boolean {
  return keyCount === 0 && !loading && !awaitingPayment;
}

const MCP = "https://agentnexus.app/api/public/mcp";
const DISCOVER = "https://agentnexus.app/api/public/discover?need=send%20transactional%20email";
const json = (value: unknown) => JSON.stringify(value, null, 2);

export function installationOptions(key: string) {
  const headers = { "x-api-key": key };
  const remote = { url: MCP, headers };
  const bridge = { command: "npx", args: ["-y", "mcp-remote", MCP, "--header", `x-api-key:${key}`] };
  return [
    { id: "universal", name: "Any remote MCP client", instruction: "Choose Streamable HTTP in your client's MCP settings. Set the server URL and private authentication header below. Your client must support custom headers.", code: `Server URL: ${MCP}\nHeader: x-api-key\nValue: ${key}` },
    { id: "claude-code", name: "Claude Code", instruction: "Run in your terminal, then check /mcp in Claude Code.", code: `claude mcp add --transport http agent-nexus ${MCP} --header "x-api-key: ${key}"` },
    { id: "codex", name: "Codex", instruction: "Add to ~/.codex/config.toml, restart Codex and check /mcp.", code: `[mcp_servers.agent-nexus]\nurl = "${MCP}"\n\n[mcp_servers.agent-nexus.http_headers]\nx-api-key = "${key}"` },
    { id: "cursor", name: "Cursor", instruction: "Add to .cursor/mcp.json or ~/.cursor/mcp.json, then enable Agent Nexus in MCP settings.", code: json({ mcpServers: { "agent-nexus": remote } }) },
    { id: "vscode", name: "VS Code / GitHub Copilot", instruction: "Add to .vscode/mcp.json. Start Agent Nexus and open Copilot in Agent mode.", code: json({ servers: { "agent-nexus": { type: "http", ...remote } } }) },
    { id: "windsurf", name: "Windsurf", instruction: "Add to ~/.codeium/windsurf/mcp_config.json and refresh Cascade's MCP servers.", code: json({ mcpServers: { "agent-nexus": { serverUrl: MCP, headers } } }) },
    { id: "opencode", name: "OpenCode", instruction: "Add to opencode.json in your project or ~/.config/opencode/opencode.json.", code: json({ mcp: { "agent-nexus": { type: "remote", ...remote, enabled: true } } }) },
    { id: "gemini", name: "Gemini CLI", instruction: "Add to ~/.gemini/settings.json, then check /mcp.", code: json({ mcpServers: { "agent-nexus": { httpUrl: MCP, headers } } }) },
    { id: "zed", name: "Zed", instruction: "Add to Zed settings.json under context_servers and enable it for your agent profile.", code: json({ context_servers: { "agent-nexus": remote } }) },
    { id: "cline", name: "Cline", instruction: "Open MCP Servers, choose Configure MCP Servers and add this entry.", code: json({ mcpServers: { "agent-nexus": { type: "streamableHttp", ...remote, disabled: false, autoApprove: [] } } }) },
    { id: "workbuddy", name: "WorkBuddy", instruction: "Add a remote Streamable HTTP server in MCP settings and approve its read-only tools.", code: json({ mcpServers: { "agent-nexus": { type: "streamableHttp", ...remote } } }) },
    { id: "desktop", name: "Claude Desktop / stdio clients", instruction: "For clients that only support local stdio servers, install Node.js first and add this bridge to the local MCP configuration. On Windows use npx.cmd instead of npx. Restart the client.", code: json({ mcpServers: { "agent-nexus": bridge } }) },
    { id: "chat", name: "ChatGPT / Claude web", instruction: "Remote connectors depend on your plan and administrator settings. Add the server URL when supported. Use your key only if the connector offers private custom headers; otherwise access is anonymous (100 calls/day). Never paste your key into a chat.", code: MCP },
    { id: "shell", name: "macOS / Linux / Windows curl", instruction: "Run in Terminal or Bash. On Windows PowerShell use curl.exe instead of curl.", code: `curl -H "x-api-key: ${key}" "${DISCOVER}"` },
    { id: "powershell", name: "Windows PowerShell", instruction: "Run in PowerShell. The returned matches include provider endpoints and current health.", code: `Invoke-RestMethod -Uri "${DISCOVER}" -Headers @{ "x-api-key" = "${key}" }` },
    { id: "python", name: "Python", instruction: "Run with Python 3. No additional package is required.", code: `import json, urllib.request\nrequest = urllib.request.Request("${DISCOVER}", headers={"x-api-key": "${key}"})\nwith urllib.request.urlopen(request, timeout=30) as response:\n    print(json.load(response))` },
    { id: "javascript", name: "JavaScript / TypeScript / Node.js", instruction: "Run in Node.js 18+ or your own trusted application. Never ship a private key in public browser code.", code: `const response = await fetch("${DISCOVER}", {\n  headers: { "x-api-key": "${key}" }\n});\nif (!response.ok) throw new Error("Discovery failed: " + response.status);\nconsole.log(await response.json());` },
    { id: "automation", name: "n8n / Make / Zapier / Power Automate", instruction: "Use an HTTP Request action: GET, the URL below, and a private x-api-key credential. Do not include the key in shared workflow exports.", code: `Method: GET\nURL: ${DISCOVER}\nHeader: x-api-key\nValue: ${key}` },
    { id: "other", name: "Other languages / frameworks / API tools", instruction: "Any system that can send HTTPS requests can call this API: Java, C#, Go, PHP, Ruby, Postman, LangChain, CrewAI, LlamaIndex and others. Configure the header privately. Use the OpenAPI document to import the full contract.", code: `GET ${DISCOVER}\nx-api-key: ${key}\n\nOpenAPI: https://agentnexus.app/openapi.json` },
  ];
}

/** Plain-language outcome of the first discovery test, shown instead of raw JSON. */
export function discoverySummary(body: unknown, withKey: boolean): string {
  const matches = typeof body === "object" && body !== null ? (body as { matches?: unknown }).matches : undefined;
  const count = Array.isArray(matches) ? matches.length : 0;
  const head = withKey ? "Your key works" : "Discovery works";
  const found = count === 0 ? "no service found for this example" : `${count} service${count === 1 ? "" : "s"} found`;
  return `${head}: ${found}, 1 call used.`;
}
