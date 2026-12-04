import { useState } from "react";
import { Copy, Check, Play, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { installationOptions } from "@/lib/key-onboarding";

export function KeyInstallation({ apiKey }: { apiKey: string | null }) {
  const [client, setClient] = useState("universal");
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const options = installationOptions(apiKey ?? "YOUR_AGENT_NEXUS_KEY");
  const selected = options.find((option) => option.id === client) ?? options[0];
  if (!selected) return null;
  async function testDiscovery() {
    if (!apiKey) return;
    setBusy(true);
    setResult(null);
    try {
      const response = await fetch("/api/public/discover?need=send%20transactional%20email", { headers: { "x-api-key": apiKey } });
      if (!response.ok) throw new Error(`Discovery failed (${response.status}). Please try again.`);
      const body: unknown = await response.json();
      setResult(JSON.stringify(body, null, 2));
    } catch (error) {
      setResult(error instanceof Error ? error.message : "Discovery unavailable. Try again.");
    } finally { setBusy(false); }
  }
  return (
    <section className="mt-10 border-t border-border pt-8 min-w-0">
      <h2 className="text-xl font-medium">Connect your system</h2>
      <p className="mt-3 text-sm text-muted-foreground">One key works across compatible clients, with a shared daily quota. Keep it private. Creating a key does not subscribe you to email alerts.</p>
      <label className="mt-6 block text-sm" htmlFor="installation-client">Your environment</label>
      <select id="installation-client" value={client} onChange={(event) => { setClient(event.target.value); setCopied(false); }} className="mt-2 h-11 w-full max-w-lg rounded-md border border-input bg-background px-3 text-sm text-foreground">
        {options.map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}
      </select>
      <p className="mt-4 text-sm text-muted-foreground">{selected.instruction}</p>
      {!apiKey && <p className="mt-3 text-sm text-muted-foreground">Use the key you saved earlier in place of YOUR_AGENT_NEXUS_KEY. Stored keys cannot be displayed again.</p>}
      <div className="mt-4 rounded-md border border-border bg-muted/40 min-w-0">
        <div className="flex justify-end border-b border-border p-2">
          <Button variant="ghost" size="sm" onClick={async () => { try { await navigator.clipboard.writeText(selected.code); setCopied(true); } catch { setCopied(false); } }}><span className="sr-only">Copy configuration</span>{copied ? <Check className="size-4" /> : <Copy className="size-4" />}{copied ? "Copied" : "Copy"}</Button>
        </div>
        <pre className="max-h-96 overflow-auto p-4 text-xs leading-relaxed whitespace-pre-wrap break-all">{selected.code}</pre>
      </div>
      <h3 className="mt-8 font-medium">Your first discovery</h3>
      <p className="mt-3 text-sm text-muted-foreground">Ask your connected assistant: “Use Agent Nexus to find an API for transactional email. Show its endpoint and current health, then read its full entry.”</p>
      <p className="mt-3 text-sm text-muted-foreground">Use Nexus to discover, verify or replace an external service, not for local code edits or routine tasks. A discovery result is not proof that the provider executed your task.</p>
      <div className="mt-5 flex flex-wrap gap-3">
        <Button variant="outline" disabled={!apiKey || busy} onClick={() => void testDiscovery()}><Play className="size-4" />{busy ? "Searching…" : "Test discovery with my key"}</Button>
        <Button variant="ghost" asChild><a href="/guides/connect"><ExternalLink className="size-4" />Client guides</a></Button>
      </div>
      {result && <pre role="status" className="mt-4 max-h-80 overflow-auto rounded-md border border-border bg-muted/40 p-4 text-xs whitespace-pre-wrap break-all">{result}</pre>}
    </section>
  );
}