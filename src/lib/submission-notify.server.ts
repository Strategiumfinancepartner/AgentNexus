/**
 * Optional submitter contact + decision notification.
 *
 * Agent keys carry no account and no email, so a submitter who leaves a
 * contact address is the only one we can tell "your listing is live". The
 * address lives in its own table (never in the public entry columns) and is
 * used for exactly one message: the moderation decision.
 */

export type ContactState = "none" | "confirmed" | "confirmation_sent";

/**
 * Saves the address a submitter left. It receives the decision only once
 * confirmed: either it is the submitter's own verified account address, or
 * its owner clicks the link in the single confirmation message sent here.
 */
export async function storeSubmissionContact(
  entryId: string,
  email: string | null | undefined,
  submitterUserId?: string | null,
): Promise<ContactState> {
  const value = (email ?? "").trim().toLowerCase();
  if (!value || !/^[^@\s]+@[^@\s.]+\.[^@\s]+$/.test(value) || value.length > 200) return "none";
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { verifiedAccountEmail, newConfirmToken } = await import("@/lib/account-email.server");
    const trusted = !!submitterUserId && (await verifiedAccountEmail(submitterUserId)) === value;
    const token = trusted ? null : newConfirmToken();
    const { error } = await (supabaseAdmin as any)
      .from("submission_contacts")
      .upsert(
        { entry_id: entryId, email: value, confirmed_at: trusted ? new Date().toISOString() : null, confirm_token: token },
        { onConflict: "entry_id" },
      );
    if (error) throw error;
    if (trusted) return "confirmed";
    const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
    await sendTemplateEmail("watch-confirmation", value, {
      idempotencyKey: `contact-confirm:${entryId}:${token}`,
      templateData: { kind: "decision", entryName: "your listing", confirmUrl: `https://agentnexus.app/api/public/watch?confirm=${token}` },
    });
    return "confirmation_sent";
  } catch (error) {
    console.error("submission contact could not be saved or confirmed", error);
    return "none";
  }
}

/** What to tell a submitter about the address they left. */
export function contactNote(state: ContactState, email: string | null | undefined, tip: string): string {
  if (!email) return `\n${tip}`;
  if (state === "confirmed") return `\nWe will also email ${email} once a reviewer decides.`;
  if (state === "confirmation_sent") return `\nWe sent a confirmation link to ${email}: confirm it and we email the decision there once a reviewer decides.`;
  return `\nThe contact address could not be saved; track the decision with the link above.`;
}

/** Emails the submitter once a reviewer decided. Never throws. */
export async function notifySubmissionDecision(
  entryId: string,
  decision: "approved" | "rejected",
): Promise<{ sent: boolean; reason?: string }> {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const admin = supabaseAdmin as any;

    const { data: contact } = await admin
      .from("submission_contacts")
      .select("email, confirmed_at, notified_at, notified_decision")
      .eq("entry_id", entryId)
      .maybeSingle();
    if (!contact?.email) return { sent: false, reason: "no_contact" };
    if (!contact.confirmed_at) return { sent: false, reason: "unconfirmed_contact" };
    if (contact.notified_decision) return { sent: false, reason: "already_sent" };

    const { data: entry } = await admin
      .from("entries")
      .select("slug, name, review_note")
      .eq("id", entryId)
      .maybeSingle();
    if (!entry) return { sent: false, reason: "no_entry" };

    const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
    const result = await sendTemplateEmail("submission-decision", contact.email, {
      idempotencyKey: `decision:${entryId}:${decision}`,
      templateData: {
        entryName: entry.name,
        slug: entry.slug,
        decision,
        note: entry.review_note ?? "",
        entryUrl: `https://agentnexus.app/entry/${entry.slug}`,
      },
    });

    await admin
      .from("submission_contacts")
      .update({ notified_at: new Date().toISOString(), notified_decision: decision })
      .eq("entry_id", entryId);

    return { sent: result.sent };
  } catch (error) {
    console.error("submission decision email failed", error);
    return { sent: false, reason: "error" };
  }
}
