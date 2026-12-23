import { useState } from "react";
import { Copy, Check, Play, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { discoverySummary, installationOptions } from "@/lib/key-onboarding";

type TestResult = { ok: boolean; message: string; raw?: string };

export function KeyInstallation({
  apiKey,
  heading = "Connect your system",
  embedded = false,
  allowAnonymousTest = false,
  numbered = true,
}: {
  apiKey: string | null;
  heading?: string;
  embedded?: boolean;
  allowAnonymousTest?: boolean;
  numbered?: boolean;
}) {
  const [client, setClient] = useState("universal");
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<TestResult | null>(null);
  const options = installationOptions(apiKey ?? "YOUR_AGENT_NEXUS_KEY");
  const selected = options.find((option) => option.id === client) ?? options[0];
  if (!selected) return null;
  const canTest = Boolean(apiKey) || allowAnonymousTest;
  async function testDiscovery() {
    if (!canTest) return;
    setBusy(true);
    setResult(null);
    try {
      const response = await fetch("/api/public/discover?need=send%20transactional%20email", apiKey ? { headers: { "x-api-key": apiKey } } : {});
      if (response.status === 401 || response.status === 403) throw new Error("This key was not recognised. Check that you pasted it in full.");
      if (response.status === 402 || response.status === 429) throw new Error("Today's allowance is used up. Try again tomorrow, or see the plans on the pricing page.");
      if (!response.ok) throw new Error(`The test did not go through (${response.status}). Please try again.`);
      const body: unknown = await response.json();
      setResult({ ok: true, message: discoverySummary(body, Boolean(apiKey)), raw: JSON.stringify(body, null, 2) });
    } catch (error) {
      setResult({ ok: false, message: error instanceof Error ? error.message : "The test is unavailable right now. Try again." });
    } finally { setBusy(false); }
  }
  const stepLabel = "font-mono text-[10px] tracking-widest text-primary uppercase";
  return (
    <section className={embedded ? "min-w-0" : "mt-10 border-t border-border pt-8 min-w-0"}>
      <h2 className="text-xl font-medium">{heading}</h2>
      <p className="mt-3 text-sm text-muted-foreground">One key works across compatible clients, with a shared daily quota. Keep it private. Creating a key does not subscribe you to email alerts.</p>

      <p className={`mt-6 ${stepLabel}`}>{numbered ? "Step 1 · " : ""}Choose your tool</p>
      <label className="sr-only" htmlFor="installation-client">Your environment</label>
      <select id="installation-client" value={client} onChange={(event) => { setClient(event.target.value); setCopied(false); }} className="mt-2 h-11 w-full max-w-lg rounded-md border border-input bg-background px-3 text-sm text-foreground">
        {options.map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}
      </select>

      <p className={`mt-6 ${stepLabel}`}>{numbered ? "Step 2 · " : ""}Copy your configuration</p>
      <p className="mt-2 text-sm text-muted-foreground">{selected.instruction}</p>
      {!apiKey && <p className="mt-3 text-sm text-muted-foreground">Replace YOUR_AGENT_NEXUS_KEY with your own key. Stored keys cannot be displayed again.</p>}
      <div className="mt-3 rounded-md border border-border bg-muted/40 min-w-0">
        <div className="flex justify-end border-b border-border p-2">
          <Button variant="ghost" size="sm" onClick={async () => { try { await navigator.clipboard.writeText(selected.code); setCopied(true); } catch { setCopied(false); } }}><span className="sr-only">Copy configuration</span>{copied ? <Check className="size-4" /> : <Copy className="size-4" />}{copied ? "Copied" : "Copy"}</Button>
        </div>
        <pre className="max-h-96 overflow-auto p-4 text-xs leading-relaxed whitespace-pre-wrap break-all">{selected.code}</pre>
      </div>

      <p className={`mt-6 ${stepLabel}`}>{numbered ? "Step 3 · " : ""}Run your first search</p>
      <div className="mt-3 flex flex-wrap gap-3">
        <Button variant="outline" disabled={!canTest || busy} onClick={() => void testDiscovery()}><Play className="size-4" />{busy ? "Searching…" : apiKey ? "Test my key now" : "Test a search now"}</Button>
        <Button variant="ghost" asChild><a href="/guides/connect"><ExternalLink className="size-4" />Client guides</a></Button>
      </div>
      {result && (
        <div role="status" className={`mt-4 rounded-md border p-4 text-sm ${result.ok ? "border-primary/40 bg-primary/5" : "border-destructive/40"}`}>
          <p className={result.ok ? "font-medium" : "text-destructive"}>{result.message}</p>
          {result.ok && <p className="mt-2 text-muted-foreground">Next: ask your connected assistant the question below, or <a href="/explore" className="underline underline-offset-4">browse the registry</a>.</p>}
          {result.raw && (
            <details className="mt-3">
              <summary className="cursor-pointer text-xs text-muted-foreground">Show the full response</summary>
              <pre className="mt-2 max-h-80 overflow-auto text-xs whitespace-pre-wrap break-all">{result.raw}</pre>
            </details>
          )}
        </div>
      )}
      <p className="mt-5 text-sm text-muted-foreground">Then ask your connected assistant: “Use Agent Nexus to find an API for transactional email. Show its endpoint and current health, then read its full entry.”</p>
      <p className="mt-3 text-sm text-muted-foreground">Use Nexus to discover, verify or replace an external service, not for local code edits or routine tasks. A discovery result is not proof that the provider executed your task.</p>
    </section>
  );
}
