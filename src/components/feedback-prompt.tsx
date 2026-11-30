import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { submitFeedback } from "@/lib/feedback.functions";
import { FEEDBACK_OUTCOMES, FEEDBACK_SEEN_KEY, OUTCOME_LABELS } from "@/lib/feedback";

type Outcome = (typeof FEEDBACK_OUTCOMES)[number];

/** Optional one-time feedback card, shown after the visitor copies a call example. Never shown twice. */
export function FeedbackPrompt({ context }: { context: string }) {
  const [open, setOpen] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [comment, setComment] = useState("");
  const send = useServerFn(submitFeedback);
  const m = useMutation({ mutationFn: send });

  useEffect(() => {
    if (localStorage.getItem(FEEDBACK_SEEN_KEY)) return;
    const onCopy = () => setTimeout(() => setOpen(true), 1500);
    window.addEventListener("nexus:copied", onCopy, { once: true });
    return () => window.removeEventListener("nexus:copied", onCopy);
  }, []);

  function close() {
    localStorage.setItem(FEEDBACK_SEEN_KEY, new Date().toISOString());
    setOpen(false);
  }
  if (!open) return null;
  const done = m.data?.ok;
  return (
    <aside aria-label="Quick feedback" className="fixed bottom-4 right-4 z-50 w-[min(22rem,calc(100vw-2rem))] rounded-lg border border-border bg-card p-4 shadow-lg">
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-medium">{done ? "Thanks, that helps." : "Did Agent Nexus help? (optional)"}</p>
        <button type="button" onClick={close} aria-label="Dismiss feedback" className="shrink-0 text-muted-foreground hover:text-foreground"><X className="size-4" /></button>
      </div>
      {!done && (
        <form
          className="mt-3 space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!outcome) return;
            m.mutate({ data: { kind: "feedback", outcome, comment, context } }, { onSuccess: (r) => { if (r.ok) localStorage.setItem(FEEDBACK_SEEN_KEY, new Date().toISOString()); } });
          }}
        >
          {FEEDBACK_OUTCOMES.map((o) => (
            <label key={o} className="flex cursor-pointer items-center gap-2 text-sm">
              <input type="radio" name="outcome" value={o} checked={outcome === o} onChange={() => setOutcome(o)} />
              {OUTCOME_LABELS[o]}
            </label>
          ))}
          <textarea value={comment} onChange={(e) => setComment(e.target.value)} maxLength={2000} rows={2} placeholder="Comment (optional)" aria-label="Comment" className="w-full rounded-md border border-border bg-background px-2 py-1 text-sm" />
          {m.data && !m.data.ok && <p className="text-xs text-destructive">{m.data.error}</p>}
          <Button type="submit" size="sm" disabled={!outcome || m.isPending}>Send</Button>
        </form>
      )}
    </aside>
  );
}
