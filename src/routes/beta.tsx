import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { submitFeedback } from "@/lib/feedback.functions";

export const Route = createFileRoute("/beta")({
  head: () => ({
    meta: [
      { title: "Join the Agent Nexus beta | Agent Nexus" },
      { name: "description", content: "Tell the founder what your agents need. Optional, no account required." },
      { property: "og:title", content: "Join the Agent Nexus beta" },
      { property: "og:description", content: "Tell the founder what your agents need. Optional, no account required." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Beta,
});

function Beta() {
  const [contact, setContact] = useState("");
  const [comment, setComment] = useState("");
  const send = useServerFn(submitFeedback);
  const m = useMutation({ mutationFn: send });
  return (
    <main className="mx-auto min-h-screen max-w-2xl px-6 py-16 text-foreground">
      <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-primary">Beta users</p>
      <h1 className="mt-3 text-4xl font-medium tracking-tight">Build Agent Nexus with us</h1>
      <p className="mt-4 text-muted-foreground">
        Beta users talk directly with the founder: what your agents look for, what failed, what is missing.
        Everything stays usable without an account. This form is optional.
      </p>
      {m.data?.ok ? (
        <p className="mt-10 rounded-lg border border-border bg-card p-6">Thanks. The founder will get back to you.</p>
      ) : (
        <form className="mt-10 space-y-4" onSubmit={(e) => { e.preventDefault(); m.mutate({ data: { kind: "beta", contact, comment, context: "beta-page" } }); }}>
          <label className="block text-sm">How can we reach you? (email, X or GitHub handle)
            <input value={contact} onChange={(e) => setContact(e.target.value)} maxLength={200} className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2" />
          </label>
          <label className="block text-sm">What do your agents use Agent Nexus for, or what is missing?
            <textarea value={comment} onChange={(e) => setComment(e.target.value)} maxLength={2000} rows={5} className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2" />
          </label>
          {m.data && !m.data.ok && <p className="text-sm text-destructive">{m.data.error}</p>}
          {m.error && <p className="text-sm text-destructive">Please leave a contact or a message.</p>}
          <Button type="submit" disabled={m.isPending}>Join the beta</Button>
        </form>
      )}
      <p className="mt-10 text-sm text-muted-foreground">
        Prefer email? Write to <a href="mailto:support@agentnexus.app?subject=Agent%20Nexus%20beta" className="text-primary">support@agentnexus.app</a>.
        Or go straight to the <Link to="/guides/connect" className="text-primary">connection guides</Link>.
      </p>
    </main>
  );
}
