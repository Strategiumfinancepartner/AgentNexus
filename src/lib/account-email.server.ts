/**
 * The only account address the app may write to on a user's behalf: the one
 * the auth system itself confirmed. Token claims are not trusted for this,
 * because some sign-in providers pass along an address nobody verified.
 */
export async function verifiedAccountEmail(userId: string | null | undefined): Promise<string | null> {
  if (!userId) return null;
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data } = await supabaseAdmin.auth.admin.getUserById(userId);
    const user = data?.user;
    if (!user?.email || !user.email_confirmed_at) return null;
    const email = user.email.toLowerCase();
    const matching = (user.identities ?? []).filter(
      (i) => String((i.identity_data as Record<string, unknown> | undefined)?.["email"] ?? "").toLowerCase() === email,
    );
    const anyVerified = matching.some(
      (i) => (i.identity_data as Record<string, unknown> | undefined)?.["email_verified"] === true,
    );
    const anyUnverified = matching.some(
      (i) => (i.identity_data as Record<string, unknown> | undefined)?.["email_verified"] === false,
    );
    if (anyUnverified && !anyVerified) return null;
    return email;
  } catch {
    return null;
  }
}

/** 32 hex characters, the format every confirmation link in the app uses. */
export function newConfirmToken(): string {
  return [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, "0")).join("");
}
