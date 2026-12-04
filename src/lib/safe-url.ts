/** Rejects webhook targets that point at loopback, private or internal hosts. */
export function isSafeWebhookUrl(raw: string): boolean {
  let u: URL;
  try { u = new URL(raw); } catch { return false; }
  if (u.protocol !== "https:" || u.username || u.password) return false;
  if (u.port && u.port !== "443") return false;
  const h = u.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (!h.includes(".") || h === "localhost" || /\.(localhost|local|internal|lan|home|corp|intranet)$/.test(h)) return false;
  if (/^[\d.]+$/.test(h) || h.includes(":")) return false; // IP literals not allowed
  if (/^(metadata|instance-data)\b/.test(h)) return false;
  return true;
}
