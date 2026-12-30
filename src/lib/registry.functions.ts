import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  ENTRY_COLUMNS,
  SAFE_ENTRY_COLUMNS,
  asPublicEntry,
  decisionBlock,
  assertAdmin,
  assertReviewer,
  listInput,
  slugify,
  submitInput,
  type Entry,
} from "@/lib/registry-core";

export { CATEGORIES } from "@/lib/registry-core";
export type { Category, Entry } from "@/lib/registry-core";

/** Approved entries, readable by any signed-in user (enforced by RLS). */
export const listEntries = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => listInput.parse(input ?? {}))
  .handler(async ({ data, context }) => {
    let query = context.supabase
      .from("entries")
      .select(SAFE_ENTRY_COLUMNS)
      .eq("status", "approved")
      .order("name", { ascending: true })
      .limit(200);

    if (data.category !== "all") query = query.eq("category", data.category);
    if (data.search) {
      // escape PostgREST reserved characters in the pattern
      const term = data.search.replace(/[%,()]/g, " ").trim();
      if (term) {
        query = query.or(
          `name.ilike.%${term}%,summary.ilike.%${term}%,endpoint.ilike.%${term}%,slug.ilike.%${term}%`,
        );
      }
    }

    const { data: rows, error } = await query;
    if (error) throw new Error(error.message);
    return ((rows ?? []) as unknown[]).map(asPublicEntry);
  });

export const getEntry = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ slug: z.string().trim().min(1).max(80) }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { data: entry, error } = await context.supabase
      .from("entries")
      .select(SAFE_ENTRY_COLUMNS)
      .eq("slug", data.slug.toLowerCase())
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!entry) return null;
    const safe = asPublicEntry(entry);

    const { data: history } = await context.supabase
      .from("health_checks")
      .select("ok, status_code, latency_ms, error, checked_at")
      .eq("entry_id", safe.id)
      .order("checked_at", { ascending: false })
      .limit(20);

    return { entry: safe, history: history ?? [] };
  });

/** Entries submitted by the signed-in user, whatever their status. */
export const listMySubmissions = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    // Private columns (reviewer note) are not readable by browser roles: the
    // server reads them for the verified caller's own rows only.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("entries")
      .select(ENTRY_COLUMNS)
      .eq("submitted_by", context.userId)
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as Entry[];
  });

export const submitEntry = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => submitInput.parse(input))
  .handler(async ({ data, context }) => {
    const { consumeRateLimit } = await import("@/lib/telemetry.server");
    const allowed = await consumeRateLimit("submit_entry", context.userId, 20, 3600);
    if (!allowed) throw new Error("Rate limit exceeded: 20 submissions per hour.");

    const base = slugify(`${data.name}-${data.category}`) || `entry-${Date.now()}`;
    let slug = base;


    for (let attempt = 0; attempt < 5; attempt++) {
      const { data: row, error } = await context.supabase
        .from("entries")
        .insert({
          slug,
          name: data.name,
          category: data.category,
          summary: data.summary,
          description: data.description ?? "",
          auth_mode: data.auth_mode,
          endpoint: data.endpoint,
          docs_url: data.docs_url,
          tags: data.tags ?? [],
          capabilities: data.capabilities ?? [],
          auth_params: data.auth_params ?? [],
          input_format: data.input_format ?? "",
          output_format: data.output_format ?? "",
          rate_limit: data.rate_limit ?? "",
          pricing: data.pricing ?? "",
          invocation_example: data.invocation_example ?? "",
          submitted_by: context.userId,
        })
        .select("slug, status")
        .single();

      if (!error) {
        const { verifiedAccountEmail } = await import("@/lib/account-email.server");
        const email = await verifiedAccountEmail(context.userId);
        if (email) {
          try {
            const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
            await sendTemplateEmail("submission-received", email, {
              idempotencyKey: `submission-received:${slug}`,
              replyTo: "support@agentnexus.app",
              templateData: {
                entryName: data.name,
                category: data.category,
                endpoint: data.endpoint,
                entryUrl: `https://agentnexus.app/entry/${slug}`,
              },
            });
          } catch (mailError) {
            console.error("submission-received email failed", mailError);
          }
        }
        return row as { slug: string; status: string };
      }
      if (error.code === "23505") {
        slug = `${base}-${Math.random().toString(36).slice(2, 6)}`;
        continue;
      }
      throw new Error(error.message);
    }
    throw new Error("Could not allocate a unique slug for this entry.");
  });

/** Roles, profile, subscription status and community reputation for the signed-in user. */
export const getMyAccess = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const [
      { data: isAdmin },
      { data: isModerator },
      { data: profile },
      { data: reputation },
      { data: liveSub },
      { data: sandboxSub },
    ] = await Promise.all([
      context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" }),
      context.supabase.rpc("has_role", { _user_id: context.userId, _role: "moderator" }),
      context.supabase
        .from("profiles")
        .select("display_name")
        .eq("id", context.userId)
        .maybeSingle(),
      context.supabase.rpc("get_reputation", { _user_id: context.userId }),
      context.supabase.rpc("has_active_subscription", {
        user_uuid: context.userId,
        check_env: "live",
      }),
      context.supabase.rpc("has_active_subscription", {
        user_uuid: context.userId,
        check_env: "sandbox",
      }),
    ]);

    const rep = (Array.isArray(reputation) ? reputation[0] : reputation) as
      | { approved_entries: number; votes_received: number }
      | null;

    return {
      userId: context.userId,
      isAdmin: Boolean(isAdmin),
      isModerator: Boolean(isModerator),
      isReviewer: Boolean(isAdmin) || Boolean(isModerator),
      hasSubscription: Boolean(liveSub) || Boolean(sandboxSub),
      displayName: (profile as { display_name?: string } | null)?.display_name ?? "",
      reputation: {
        approvedEntries: rep?.approved_entries ?? 0,
        votesReceived: rep?.votes_received ?? 0,
      },
    };
  });

/** Vote counts for approved entries plus the entries the caller voted on. */
export const listVotes = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const [{ data: counts }, { data: mine }] = await Promise.all([
      context.supabase.rpc("entry_vote_totals"),
      context.supabase.from("entry_votes").select("entry_id").eq("user_id", context.userId),
    ]);
    const votes: Record<string, number> = {};
    for (const row of (counts ?? []) as { entry_id: string; votes: number }[]) {
      votes[row.entry_id] = row.votes;
    }
    return {
      votes,
      mine: ((mine ?? []) as { entry_id: string }[]).map((r) => r.entry_id),
    };
  });

/** Add or remove the caller's vote on an approved entry. */
export const toggleVote = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ entryId: z.string().uuid() }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { data: existing } = await context.supabase
      .from("entry_votes")
      .select("id")
      .eq("entry_id", data.entryId)
      .eq("user_id", context.userId)
      .maybeSingle();

    if (existing) {
      const { error } = await context.supabase
        .from("entry_votes")
        .delete()
        .eq("id", (existing as { id: string }).id);
      if (error) throw new Error(error.message);
      return { voted: false as const };
    }

    const { error } = await context.supabase
      .from("entry_votes")
      .insert({ entry_id: data.entryId, user_id: context.userId });
    if (error) throw new Error(error.message);
    return { voted: true as const };
  });

export const listModerationQueue = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertReviewer(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("entries")
      .select(ENTRY_COLUMNS)
      .eq("status", "pending")
      .order("created_at", { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []) as Entry[];
  });

export type SpamBlock = {
  id: string;
  actor: string;
  name: string;
  category: string;
  summary: string;
  endpoint: string;
  score: number;
  reasons: string[];
  created_at: string;
};

/** Reviewer-only: audit log of submissions refused by the automatic filter. */
export const listSpamBlocks = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertReviewer(context);
    const { data, error } = await (context.supabase as any)
      .from("spam_blocks")
      .select("id, actor, name, category, summary, endpoint, score, reasons, created_at")
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) throw new Error(error.message);
    return (data ?? []) as SpamBlock[];
  });

export const moderateEntry = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        id: z.string().uuid(),
        decision: z.enum(["approved", "rejected"]),
        note: z.string().trim().max(500).optional().default(""),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    await assertReviewer(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [{ data: current }, { data: isAdmin }] = await Promise.all([
      supabaseAdmin.from("entries").select("status, submitted_by").eq("id", data.id).maybeSingle(),
      context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" }),
    ]);
    if (!current) throw new Error("Listing not found");
    const blocked = decisionBlock({
      status: current.status,
      submittedBy: current.submitted_by,
      userId: context.userId,
      isAdmin: Boolean(isAdmin),
    });
    if (blocked) throw new Error(blocked);

    // The status filter makes the decision a one-time step even when two
    // reviewers click at the same moment.
    const { data: updated, error } = await context.supabase
      .from("entries")
      .update({
        status: data.decision,
        review_note: data.note || null,
        reviewed_by: context.userId,
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", data.id)
      .eq("status", "pending")
      .select("id");
    if (error) throw new Error(error.message);
    if (!updated?.length) throw new Error("This listing was already decided.");

    // Tell the submitter, when they left an address. Best-effort: a mail
    // failure must never block moderation.
    const { notifySubmissionDecision } = await import("@/lib/submission-notify.server");
    const notified = await notifySubmissionDecision(data.id, data.decision);

    return { ok: true as const, notified: notified.sent };
  });

/** Reviewer-only: verified badge and sponsored placement. */
export const setEntryFlags = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        id: z.string().uuid(),
        verified: z.boolean().optional(),
        featured: z.boolean().optional(),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    await assertReviewer(context);
    const patch: {
      verified?: boolean;
      verified_at?: string | null;
      verified_by?: string | null;
      featured?: boolean;
    } = {};
    if (typeof data.verified === "boolean") {
      patch.verified = data.verified;
      patch.verified_at = data.verified ? new Date().toISOString() : null;
      patch.verified_by = data.verified ? context.userId : null;
    }
    if (typeof data.featured === "boolean") patch.featured = data.featured;
    if (Object.keys(patch).length === 0) return { ok: true as const };

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [{ data: current }, { data: isAdmin }] = await Promise.all([
      supabaseAdmin.from("entries").select("submitted_by").eq("id", data.id).maybeSingle(),
      context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" }),
    ]);
    if (!current) throw new Error("Listing not found");
    if (!isAdmin && current.submitted_by === context.userId) {
      throw new Error("Reviewers cannot badge or feature their own listing.");
    }

    const { error } = await context.supabase.from("entries").update(patch).eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true as const };
  });

/** Admin-only: probe approved endpoints now and persist the results. */
export const runHealthChecksNow = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { runHealthChecks } = await import("@/lib/health.server");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    return await runHealthChecks(supabaseAdmin as never, 50);
  });
