import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { assertAdmin } from "@/lib/registry-core";

export type OutreachRow = {
  slug: string;
  name: string;
  category: string;
  endpoint: string;
  docs_url: string | null;
  source: string | null;
  created_at: string;
  emails: string[];
};

/** Admin-only: approved third-party listings with every known contact email. Sends nothing. */
export const listOutreachTargets = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: entries, error } = await supabaseAdmin
      .from("entries")
      .select("id, slug, name, category, endpoint, docs_url, source, created_at, submitted_by")
      .eq("status", "approved")
      .order("created_at", { ascending: false })
      .limit(1000);
    if (error) throw new Error(error.message);
    const ids = (entries ?? []).map((e) => e.id);
    const { data: contacts } = ids.length
      ? await supabaseAdmin.from("submission_contacts").select("entry_id, email").in("entry_id", ids)
      : { data: [] as { entry_id: string; email: string }[] };
    const byEntry = new Map<string, Set<string>>();
    for (const c of contacts ?? []) {
      const s = byEntry.get(c.entry_id) ?? new Set<string>();
      s.add(c.email.toLowerCase());
      byEntry.set(c.entry_id, s);
    }
    const userIds = [...new Set((entries ?? []).map((e) => e.submitted_by).filter((x): x is string => !!x))];
    const userEmail = new Map<string, string>();
    await Promise.all(
      userIds.map(async (uid) => {
        const { data } = await supabaseAdmin.auth.admin.getUserById(uid);
        if (data.user?.email) userEmail.set(uid, data.user.email.toLowerCase());
      }),
    );
    const rows: OutreachRow[] = [];
    for (const e of entries ?? []) {
      const s = byEntry.get(e.id) ?? new Set<string>();
      const ue = e.submitted_by ? userEmail.get(e.submitted_by) : undefined;
      if (ue) s.add(ue);
      if (s.size === 0) continue;
      rows.push({ slug: e.slug, name: e.name, category: e.category, endpoint: e.endpoint, docs_url: e.docs_url, source: e.source, created_at: e.created_at, emails: [...s] });
    }
    return rows;
  });
