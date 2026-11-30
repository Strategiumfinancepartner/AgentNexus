import { createServerFn } from "@tanstack/react-start";
import { feedbackSchema, underDailyLimit } from "./feedback";

/** Public, anonymous: stores optional feedback or beta interest. No account required. */
export const submitFeedback = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => feedbackSchema.parse(d))
  .handler(async ({ data }) => {
    const { getRequestIP } = await import("@tanstack/react-start/server");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const ip = getRequestIP({ xForwardedFor: true }) ?? "unknown";
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`feedback:${ip}`));
    const source_hash = Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 32);
    const since = new Date(Date.now() - 86_400_000).toISOString();
    const { count } = await supabaseAdmin
      .from("user_feedback")
      .select("id", { count: "exact", head: true })
      .eq("source_hash", source_hash)
      .gte("created_at", since);
    if (!underDailyLimit(count ?? 0)) return { ok: false as const, error: "Thanks, we already have your feedback for today." };
    const { error } = await supabaseAdmin.from("user_feedback").insert({
      kind: data.kind,
      outcome: data.outcome ?? null,
      comment: data.comment || null,
      contact: data.contact || null,
      context: data.context || null,
      source_hash,
    });
    if (error) {
      console.error("feedback insert failed", error.message);
      return { ok: false as const, error: "Could not save right now. Please email support@agentnexus.app." };
    }
    return { ok: true as const };
  });
