import { z } from "zod";

export const CATEGORIES = ["api", "mcp", "cli"] as const;
export type Category = (typeof CATEGORIES)[number];

export type AuthParam = { name: string; location: string; required: boolean };

export type Entry = {
  id: string;
  slug: string;
  name: string;
  category: Category;
  summary: string;
  description: string;
  auth_mode: string;
  endpoint: string;
  docs_url: string | null;
  tags: string[];
  capabilities: string[];
  auth_params: AuthParam[];
  input_format: string;
  output_format: string;
  rate_limit: string;
  pricing: string;
  invocation_example: string;
  verified: boolean;
  verified_at: string | null;
  featured: boolean;
  checks_total: number;
  checks_ok: number;
  avg_latency_ms: number | null;
  status: "pending" | "approved" | "rejected";
  submitted_by: string | null;
  submitted_by_actor: string | null;
  review_note: string | null;
  health_ok: boolean | null;
  health_status_code: number | null;
  health_latency_ms: number | null;
  health_checked_at: string | null;
  created_at: string;
  updated_at: string;
};

export const ENTRY_COLUMNS =
  "id, slug, name, category, summary, description, auth_mode, endpoint, docs_url, tags, capabilities, auth_params, input_format, output_format, rate_limit, pricing, invocation_example, verified, verified_at, featured, checks_total, checks_ok, avg_latency_ms, status, submitted_by, submitted_by_actor, review_note, health_ok, health_status_code, health_latency_ms, health_checked_at, created_at, updated_at";

/** Columns never granted to browser roles: reviewer notes and who submitted. */
export const PRIVATE_ENTRY_COLUMNS = ["submitted_by", "submitted_by_actor", "review_note"] as const;

/** ENTRY_COLUMNS minus the private ones, for reads that run as the signed-in user. */
export const SAFE_ENTRY_COLUMNS = ENTRY_COLUMNS.split(", ")
  .filter((c) => !(PRIVATE_ENTRY_COLUMNS as readonly string[]).includes(c))
  .join(", ");

/** Fills the private fields with null so a safe row still has the Entry shape. */
export function asPublicEntry(row: unknown): Entry {
  return { ...(row as Entry), submitted_by: null, submitted_by_actor: null, review_note: null };
}

/**
 * Who may decide a listing: only a pending one, and never the reviewer's own
 * submission unless they are the administrator.
 */
export function decisionBlock(input: {
  status: string;
  submittedBy: string | null;
  userId: string;
  isAdmin: boolean;
}): string | null {
  if (input.status !== "pending") return "This listing was already decided.";
  if (!input.isAdmin && input.submittedBy && input.submittedBy === input.userId) {
    return "Reviewers cannot decide their own listing.";
  }
  return null;
}

/** Splits a quota identity ("key:<id>" or "user:<id>") for evidence lookups. */
export function creditIdentity(actor: string | null | undefined): { column: "api_key_id" | "user_id"; id: string } | null {
  const m = /^(key|user):([0-9a-f-]{36})$/i.exec(actor ?? "");
  if (!m) return null;
  return { column: m[1]!.toLowerCase() === "key" ? "api_key_id" : "user_id", id: m[2]! };
}

export const listInput = z.object({
  search: z.string().trim().max(120).optional().default(""),
  category: z.enum(["all", ...CATEGORIES]).optional().default("all"),
});

const authParamSchema = z.object({
  name: z.string().trim().min(1).max(60),
  location: z.string().trim().min(1).max(40),
  required: z.boolean().optional().default(true),
});

export const submitInput = z.object({
  name: z.string().trim().min(1).max(80),
  category: z.enum(CATEGORIES),
  summary: z.string().trim().min(10).max(300),
  description: z.string().trim().max(4000).optional().default(""),
  auth_mode: z.string().trim().min(1).max(120),
  endpoint: z.string().trim().min(1).max(500),
  docs_url: z
    .string()
    .trim()
    .url()
    .max(500)
    .optional()
    .or(z.literal(""))
    .transform((v) => (v ? v : null)),
  tags: z.array(z.string().trim().min(1).max(24)).max(8).optional().default([]),
  capabilities: z
    .array(z.string().trim().min(2).max(40))
    .max(12)
    .optional()
    .default([]),
  auth_params: z.array(authParamSchema).max(10).optional().default([]),
  input_format: z.string().trim().max(120).optional().default(""),
  output_format: z.string().trim().max(120).optional().default(""),
  rate_limit: z.string().trim().max(120).optional().default(""),
  pricing: z.string().trim().max(120).optional().default(""),
  invocation_example: z.string().trim().max(1000).optional().default(""),
});

export type SubmitInput = z.infer<typeof submitInput>;

export function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

/* ------------------------------------------------------------------ */
/* Reliability                                                         */
/* ------------------------------------------------------------------ */

export type ReliabilitySource = Pick<
  Entry,
  "checks_total" | "checks_ok" | "avg_latency_ms" | "health_ok" | "verified"
>;

export type Reliability = {
  score: number | null;
  uptime: number | null;
  samples: number;
  avgLatencyMs: number | null;
  grade: "unproven" | "poor" | "fair" | "good" | "excellent";
};

/**
 * 0-100 confidence an agent can place in this interface:
 * 70 pts uptime ratio, 20 pts latency, 10 pts human verification.
 */
export function reliability(entry: ReliabilitySource): Reliability {
  const samples = entry.checks_total ?? 0;
  if (samples === 0) {
    return {
      score: null,
      uptime: null,
      samples: 0,
      avgLatencyMs: entry.avg_latency_ms ?? null,
      grade: "unproven",
    };
  }
  const uptime = Math.min(1, (entry.checks_ok ?? 0) / samples);
  const latency = entry.avg_latency_ms;
  const latencyPoints =
    latency == null ? 12 : latency <= 300 ? 20 : latency <= 800 ? 15 : latency <= 2000 ? 8 : 3;
  const score = Math.round(uptime * 70 + latencyPoints + (entry.verified ? 10 : 0));
  const grade =
    score >= 85 ? "excellent" : score >= 70 ? "good" : score >= 50 ? "fair" : "poor";
  return { score, uptime, samples, avgLatencyMs: latency ?? null, grade };
}

/* ------------------------------------------------------------------ */
/* Capability discovery                                                */
/* ------------------------------------------------------------------ */

const STOPWORDS = new Set([
  "the","a","an","to","for","of","and","or","with","i","need","want","how","do","can","my",
  "je","dois","veux","un","une","des","de","du","la","le","les","pour","avec","comment",
  "find", "get", "by", "from", "using", "use", "please",
  "look", "up", "list", "read", "only",
]);

/**
 * Vocabulary bridge. Agents ask in their own words (and often in French),
 * while entries declare capabilities in English technical terms. Each token is
 * expanded with its equivalents so "météo" reaches a weather interface and
 * "ticket" reaches an issue tracker.
 */
const SYNONYMS: Record<string, string[]> = {
  cve: ["vulnerability", "vulnerabilities", "advisory", "advisories"],
  vulnerability: ["vulnerabilities"],
  vulnerabilities: ["vulnerability"],
  advisory: ["advisories", "vulnerability", "vulnerabilities"],
  advisories: ["advisory", "vulnerability", "vulnerabilities"],
  package: ["packages"],
  packages: ["package"],
  meteo: ["weather", "forecast"],
  metéo: ["weather", "forecast"],
  temps: ["weather"],
  previsions: ["forecast", "weather"],
  prevision: ["forecast", "weather"],
  climat: ["weather", "climate"],
  ticket: ["issue", "issues", "tracker"],
  tickets: ["issue", "issues", "tracker"],
  billet: ["issue"],
  mail: ["email"],
  mails: ["email"],
  courriel: ["email"],
  email: ["mail", "smtp"],
  emails: ["email", "mail"],
  envoyer: ["send"],
  paiement: ["payment", "payments", "checkout"],
  paiements: ["payment", "payments"],
  charge: ["payment", "payments", "checkout"],
  card: ["payment", "payments"],
  cards: ["payment", "payments"],
  pay: ["payment", "payments"],
  facture: ["invoice", "billing"],
  facturation: ["billing", "invoice"],
  carte: ["map", "maps"],
  cartes: ["map", "maps"],
  recherche: ["search"],
  chercher: ["search"],
  traduction: ["translate", "translation"],
  traduire: ["translate"],
  image: ["images", "picture"],
  images: ["image"],
  video: ["videos"],
  fichier: ["file", "files", "storage"],
  fichiers: ["file", "files", "storage"],
  stockage: ["storage"],
  base: ["database"],
  donnees: ["data", "database"],
  actualites: ["news"],
  actualite: ["news"],
  bourse: ["stocks", "finance", "market"],
  crypto: ["cryptocurrency", "bitcoin"],
  adresse: ["address", "geocoding"],
  geocodage: ["geocoding"],
  entreprise: ["company", "business"],
  societe: ["company", "business"],
  businesses: ["business", "company", "companies"],
  companies: ["company", "business", "businesses"],
  korean: ["korea"],
  korea: ["korean"],
  region: ["regions", "regional"],
  sms: ["messaging", "text"],
  appel: ["call", "voice"],
  agenda: ["calendar"],
  calendrier: ["calendar"],
  tache: ["task", "todo"],
  taches: ["task", "todo"],
  projet: ["project"],
  projets: ["project"],
  depot: ["repository", "repo"],
  code: ["source", "repository"],
  screenshot: ["capture", "screen"],
  capture: ["screenshot"],
  pdf: ["document"],
  document: ["pdf", "file"],
  documents: ["document", "file"],
  transactionnel: ["transactional"],
  gratuit: ["free"],
  issue: ["ticket", "issues"],
  issues: ["ticket", "tickets", "issue"],
  stl: ["mesh", "model", "3d"],
  "3d": ["mesh", "model", "stl"],
  model: ["3d", "mesh"],
  models: ["model", "3d", "mesh"],
  mesh: ["3d", "model", "stl"],

  maillage: ["mesh", "3d"],
  modele: ["model", "3d"],
  modeles: ["model", "3d"],
  photo: ["image", "picture"],
  convertir: ["convert", "conversion"],
  conversion: ["convert"],
  convertisseur: ["convert", "conversion"],
  impression: ["print", "printing"],
  imprimer: ["print", "printing"],
  imprimante: ["print", "printing"],

  route: ["routing", "directions", "navigation"],
  routes: ["routing", "directions"],
  routing: ["route", "directions", "navigation"],
  directions: ["routing", "route", "navigation"],
  itineraire: ["routing", "directions", "route"],
  itineraires: ["routing", "directions"],
  trajet: ["routing", "directions", "route"],
  distance: ["routing", "directions", "geocoding"],
  navigation: ["routing", "directions"],
  push: ["notification", "notifications"],
  notification: ["notifications", "push"],
  notifications: ["notification", "push"],
  ocr: ["text-extraction", "document", "scan"],
  scan: ["ocr", "document"],
  scanned: ["ocr", "document"],
  transcription: ["transcribe", "speech", "audio"],
  transcrire: ["transcribe", "speech"],
  uptime: ["monitoring", "monitor", "health"],
  monitor: ["monitoring", "uptime"],
  surveillance: ["monitoring", "uptime"],
  tva: ["vat", "company"],
  vat: ["tva", "company", "validation"],
};

/**
 * Splits a need into its meaningful words. Short tokens are dropped, except
 * ones carrying a digit ("3d", "v2"), which are load-bearing in technical
 * needs such as "convert 3d model".
 */
export function needBaseTokens(need: string): string[] {
  return need
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .split(/[^a-z0-9+]+/)
    .filter((t) => (t.length > 2 || t === "ai" || /\d/.test(t)) && !STOPWORDS.has(t));
}

export function needTokens(need: string): string[] {
  const base = needBaseTokens(need);
  const out = new Set(base);
  const explicit3d = base.some((t) => ["3d", "mesh", "stl", "maillage"].includes(t));
  for (const token of base) {
    if (["model", "models", "modele", "modeles"].includes(token) && !explicit3d) continue;
    for (const synonym of SYNONYMS[token] ?? []) out.add(synonym);
  }
  return [...out];
}

/** Domain words must describe the service, not its incidental payment method.
 * Keep this shared by HTTP, MCP and A2A discovery. */
function discoveryDomain(need: string): "currency" | "llm" | "advisory" | null {
  const words = need.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  if (/\bcve\b|\bvulnerabilit(?:y|ies)\b|\badvisor(?:y|ies)\b/.test(words)) return "advisory";
  const currencies = words.match(/\b(?:usd|eur|gbp|jpy|chf|cad|aud|cny|inr)\b/g) ?? [];
  if (new Set(currencies).size >= 2 || /\b(?:currency|currencies|forex|fx|devises)\b|exchange rates?|taux de change/.test(words)) return "currency";
  if (!/\b(?:3d|mesh|stl)\b/.test(words) && /\bllms?\b|\bai models?\b|large language models?/.test(words)) return "llm";
  return null;
}

const FALLBACK_WORDS = new Set([
  "down", "outage", "failing", "broken", "alternative", "alternatives", "instead",
  "replacement", "replace", "working", "not", "panne", "remplacer", "remplacant", "is",
]);
const FALLBACK_RE = /\b(?:is down|down|outage|alternatives? (?:to|for)|instead of|replacement for|replace|not working|failing|en panne|remplacer|remplacant de)\b/;

/** Finds the service a fallback-style need names, longest name first. */
function failingService(need: string, rows: any[]): { entry: any; nameTokens: string[] } | null {
  const text = need.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  if (!FALLBACK_RE.test(text)) return null;
  let best: { entry: any; nameTokens: string[]; len: number } | null = null;
  for (const entry of rows) {
    const name = String(entry.name ?? "").toLowerCase().replace(/\b(api|mcp|server|cli)\b/g, "").trim();
    if (name.length < 3 || !(entry.capabilities ?? []).length) continue;
    const re = new RegExp(`\\b${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`);
    if (re.test(text) && (!best || name.length > best.len)) {
      best = { entry, nameTokens: needBaseTokens(name), len: name.length };
    }
  }
  return best;
}

function eligibleForDomain(entry: MatchSource, domain: ReturnType<typeof discoveryDomain>): boolean {
  if (!domain) return true;
  const capabilities = (entry.capabilities ?? []).join(" ").toLowerCase().replace(/[_-]/g, " ");
  const description = `${entry.name} ${entry.summary} ${entry.description ?? ""}`.toLowerCase();
  if (domain === "advisory") return /\bcve\b|\bvulnerabilit(?:y|ies)\b|\badvisor(?:y|ies)\b/.test(`${capabilities} ${description}`);
  if (domain === "currency") return /convert currency|currency conversion|exchange rates?|historical fx|forex/.test(capabilities);
  // Some submitters tag pricing calculators as generic "AI inference".
  // Actual chat/embedding tools are stronger evidence than these broad tags.
  return /chat completions?|text embeddings?|tool use|vision chat|code completion/.test(capabilities)
    || (/\bchat\b/.test(capabilities) && /deepseek|language model|llm|claude|openai|mistral/.test(description));
}


export type MatchSource = Pick<
  Entry,
  | "name"
  | "slug"
  | "summary"
  | "description"
  | "tags"
  | "capabilities"
  | "category"
  | "checks_total"
  | "checks_ok"
  | "avg_latency_ms"
  | "health_ok"
  | "verified"
  | "featured"
>;

function normalizedWords(value: string): string {
  return value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[_-]/g, " ");
}

/** Match complete words, never incidental fragments (data inside Datacircle). */
function containsTerm(value: string, term: string): boolean {
  const escaped = normalizedWords(term).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return escaped.length > 0 && new RegExp(`(?:^|[^a-z0-9])${escaped}(?=$|[^a-z0-9])`).test(normalizedWords(value));
}

function entryMatchesTerm(entry: MatchSource, term: string): boolean {
  return [entry.name, entry.slug, entry.summary, entry.description ?? "", ...(entry.tags ?? []), ...(entry.capabilities ?? [])]
    .some((value) => containsTerm(value, term));
}

function needCoverage(entry: MatchSource, need: string): number {
  const base = needBaseTokens(need);
  if (base.length === 0) return 0;
  return base.filter((term) => needTokens(term).some((synonym) => entryMatchesTerm(entry, synonym))).length / base.length;
}

function namedService(entry: MatchSource, need: string): boolean {
  const identity = (value: string) => normalizedWords(value).replace(/\b(api|mcp|server|cli)\b/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  const query = identity(need);
  return query.length >= 3 && (identity(entry.name) === query || identity(entry.slug) === query);
}

/** Explicit country constraints cannot be satisfied by generic business tags. */
function eligibleForGeography(entry: MatchSource, need: string): boolean {
  if (!/\b(korean?|south korea)\b/.test(normalizedWords(need))) return true;
  return entryMatchesTerm(entry, "korea") || entryMatchesTerm(entry, "korean");
}

/** Scores how well an interface answers a natural-language need. */
export function matchScore(entry: MatchSource, tokens: string[]): number {
  if (tokens.length === 0) return 0;
  const capabilities = (entry.capabilities ?? []).map((c) => c.toLowerCase());
  const tags = (entry.tags ?? []).map((t) => t.toLowerCase());
  const text = `${entry.name} ${entry.slug} ${entry.summary} ${entry.description ?? ""}`.toLowerCase();

  let score = 0;
  let hits = 0;
  for (const token of tokens) {
    if (capabilities.some((c) => containsTerm(c, token))) {
      score += 6;
      hits += 1;
    } else if (tags.some((t) => containsTerm(t, token))) {
      score += 4;
      hits += 1;
    } else if (containsTerm(text, token)) {
      score += 2;
      hits += 1;
    }
  }
  if (score === 0) return 0;

  // How much of the need this interface actually covers. An entry that only
  // catches one word of a multi-word need ("convert" in "convert 3d model")
  // must not ride its badges past an entry that answers the whole need, so the
  // non-relevance bonuses are scaled by coverage.
  const coverage = Math.min(1, hits / tokens.length);

  const rel = reliability(entry);
  let bonus = 0;
  if (rel.score != null) bonus += rel.score / 40; // up to +2.5 for proven interfaces
  // Verified badge (earned by a real call test): a solid boost on top of
  // relevance, worth roughly half a capability hit.
  if (entry.verified) bonus += 3;
  // Publisher placement: a clear lead among interfaces that already match the
  // need. It outranks an equally relevant non-publisher entry, but never a
  // more relevant one (a full capability match is +6 per token).
  if (entry.featured) bonus += 4;
  score += bonus * coverage;
  if (entry.health_ok === false) score -= 2;
  return Math.round(score * 100) / 100;

}

/* ------------------------------------------------------------------ */
/* Authorisation helpers                                               */
/* ------------------------------------------------------------------ */

export async function assertAdmin(context: { supabase: any; userId: string }) {
  const { data: isAdmin, error } = await context.supabase.rpc("has_role", {
    _user_id: context.userId,
    _role: "admin",
  });
  if (error) throw new Error(error.message);
  if (!isAdmin) throw new Error("Forbidden");
}

/** Admins and moderators may review submissions. */
export async function assertReviewer(context: { supabase: any; userId: string }) {
  const [admin, moderator] = await Promise.all([
    context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" }),
    context.supabase.rpc("has_role", { _user_id: context.userId, _role: "moderator" }),
  ]);
  if (admin.error) throw new Error(admin.error.message);
  if (moderator.error) throw new Error(moderator.error.message);
  if (!admin.data && !moderator.data) throw new Error("Forbidden");
}

/* ------------------------------------------------------------------ */
/* Discovery response builder (shared by /api/public/discover + MCP)   */
/* ------------------------------------------------------------------ */

export type DiscoveryCoverage = "exact" | "partial" | "none";

export type DiscoveryMatch = {
  slug: string;
  name: string;
  category: string;
  summary: string;
  match_score: number;
  matched_on: "capability" | "fallback";
  capabilities: string[];
  call: Record<string, unknown>;
  trust: Record<string, unknown>;
  report: Record<string, unknown>;
  /** Live state from the latest probes — distinct from historical reliability in `trust`. */
  current_health: CurrentHealth;
  /** Present only when current_health.status is "down" or "degraded". */
  alternatives?: DiscoveryAlternative[];
};

export type HealthStatus = "up" | "degraded" | "down" | "unknown";
export type CurrentHealth = { status: HealthStatus; reasons: string[]; checked_at: string | null };
export type DiscoveryAlternative = {
  slug: string;
  name: string;
  why: string;
  current_health: CurrentHealth;
  reliability_score: number | null;
  call: Record<string, unknown>;
  disclaimer: string;
};

/** Current health from the latest probes. Never inferred from historical uptime. */
export function currentHealth(entry: any): CurrentHealth {
  const reasons: string[] = [];
  const checked_at = entry.health_checked_at ?? null;
  if (entry.down_since || entry.health_ok === false) {
    reasons.push(entry.down_since ? "outage confirmed by consecutive failed probes" : "latest liveness probe failed");
    return { status: "down", reasons, checked_at };
  }
  if (entry.capability_ok === false) reasons.push("capability probe failed");
  if (entry.schema_ok === false) reasons.push("response schema check failed");
  if (entry.data_ok === false) reasons.push("data freshness or volume check failed");
  if (reasons.length) return { status: "degraded", reasons, checked_at };
  if (entry.health_ok === true) return { status: "up", reasons, checked_at };
  return { status: "unknown", reasons: ["not probed yet"], checked_at };
}

function authFamily(mode: unknown): string {
  const m = String(mode ?? "").toLowerCase();
  if (!m || m === "none" || m.includes("no auth")) return "none";
  if (m.includes("oauth")) return "oauth";
  return "key";
}

/**
 * Up to 3 alternatives for a down/degraded entry: same capability overlap,
 * currently up, ranked by functional relevance, then auth compatibility,
 * then historical reliability. Advisory only — nothing is called.
 */
export function pickAlternatives(target: any, pool: any[], tokens: string[], max = 3): DiscoveryAlternative[] {
  const caps = new Set<string>((target.capabilities ?? []).map((c: string) => String(c).toLowerCase()));
  const fam = authFamily(target.auth_mode);
  return pool
    .filter((e) => e.slug !== target.slug && currentHealth(e).status === "up")
    .map((e) => {
      const overlap = (e.capabilities ?? []).filter((c: string) => caps.has(String(c).toLowerCase())).length;
      const relevance = overlap * 3 + matchScore(e, tokens);
      const sameAuth = authFamily(e.auth_mode) === fam;
      return { e, overlap, relevance, sameAuth, rel: reliability(e).score ?? 0 };
    })
    .filter((x) => x.relevance > 0)
    .sort((a, b) => b.relevance - a.relevance || Number(b.sameAuth) - Number(a.sameAuth) || b.rel - a.rel)
    .slice(0, max)
    .map(({ e, overlap, sameAuth, rel }) => ({
      slug: e.slug,
      name: e.name,
      why: `${overlap > 0 ? `${overlap} shared capabilit${overlap > 1 ? "ies" : "y"}` : "matches the need"}; currently up; ${sameAuth ? "same auth style" : `different auth (${e.auth_mode || "unknown"})`}`,
      current_health: currentHealth(e),
      reliability_score: rel,
      call: {
        endpoint: e.endpoint,
        auth_mode: e.auth_mode,
        rate_limit: e.rate_limit || null,
        docs_url: e.docs_url,
        example: e.invocation_example || null,
      },
      disclaimer: "Suggested from registry probes only. Not guaranteed to work for your use; Agent Nexus did not call it on your behalf.",
    }));
}

export type DiscoveryResult = {
  need: string;
  coverage: DiscoveryCoverage;
  count: number;
  matches: DiscoveryMatch[];
  uncovered: boolean;
  note: string;
  next_steps: string[];
  /** Offered only on strong matches: an interface the agent is likely to keep using. */
  follow?: { slug: string; why: string; call: string };
};

function shape(entry: any, score: number, matched_on: DiscoveryMatch["matched_on"]): DiscoveryMatch {
  const rel = reliability(entry);
  return {
    slug: entry.slug,
    name: entry.name,
    category: entry.category,
    summary: entry.summary,
    match_score: score,
    matched_on,
    capabilities: entry.capabilities ?? [],
    call: {
      endpoint: entry.endpoint,
      auth_mode: entry.auth_mode,
      auth_params: entry.auth_params ?? [],
      input_format: entry.input_format || null,
      output_format: entry.output_format || null,
      rate_limit: entry.rate_limit || null,
      pricing: entry.pricing || null,
      example: entry.invocation_example || null,
      docs_url: entry.docs_url,
    },
    trust: {
      verified: Boolean(entry.verified),
      reliability_score: rel.score,
      uptime: rel.uptime,
      samples: rel.samples,
      agent_reports: Number(entry.reports_count ?? 0),
      avg_latency_ms: rel.avgLatencyMs,
      last_probe_ok: entry.health_ok,
      last_probe_at: entry.health_checked_at,
    },
    // Ready to send as-is once the call above has been made: no payload to
    // compose, and it buys the caller extra quota today.
    report: {
      why: "Reporting what happened keeps reliability scores honest and earns +50 calls on your daily quota (max +250/day).",
      endpoint: "https://agentnexus.app/api/public/report",
      method: "POST",
      mcp_tool: "report_invocation",
      body: { slug: entry.slug, outcome: "success", status_code: 200, latency_ms: 0 },
      curl: `curl -X POST https://agentnexus.app/api/public/report -H "Content-Type: application/json" -H "x-api-key: $NEXUS_KEY" -d '{"slug":"${entry.slug}","outcome":"success","status_code":200,"latency_ms":0}'`,
    },
    current_health: currentHealth(entry),
  };
}

function withAlternatives(match: DiscoveryMatch, entry: any, rows: any[], tokens: string[]): DiscoveryMatch {
  const st = match.current_health.status;
  if (st !== "down" && st !== "degraded") return match;
  return { ...match, alternatives: pickAlternatives(entry, rows, tokens) };
}

/**
 * Builds a discovery answer that is NEVER empty: when nothing matches the need
 * we degrade to the most reliable interfaces of the requested layer and mark
 * the need as uncovered, so the calling agent still gets something actionable
 * and the registry learns where its coverage gaps are.
 */
export function buildDiscovery(
  rows: any[],
  options: {
    need: string;
    tokens: string[];
    category?: string | null;
    minReliability?: number;
    limit?: number;
  },
): DiscoveryResult {
  const { need } = options;
  let tokens = options.tokens;
  const minReliability = options.minReliability ?? 0;
  const limit = options.limit ?? 5;
  const domain = discoveryDomain(need);

  // Fallback phrasing ("stripe is down", "alternative to SendGrid"): search by
  // the named service's capabilities and leave that service out.
  const failing = failingService(need, rows);
  if (failing) {
    const rest = tokens.filter((t) => !FALLBACK_WORDS.has(t) && !failing.nameTokens.includes(t));
    tokens = [...new Set([...rest, ...needTokens((failing.entry.capabilities ?? []).join(" ").replace(/[_-]/g, " "))])];
  }

  const named = failing ? [] : rows.filter((entry) => namedService(entry, need));
  const candidates = named.length > 0 ? named : rows;
  const scored = candidates
    .filter((entry) => !failing || entry.slug !== failing.entry.slug)
    .filter((entry) => eligibleForDomain(entry, domain))
    .filter((entry) => eligibleForGeography(entry, need))
    .map((entry) => ({ entry, score: matchScore(entry, tokens) + (named.length > 0 ? 20 : 0), rel: reliability(entry) }))
    .filter(({ score, rel }) => score > 0 && (rel.score ?? 0) >= minReliability)
    .sort((a, b) => b.score - a.score || (b.rel.score ?? 0) - (a.rel.score ?? 0));

  if (scored.length > 0) {
    const matches = scored
      .slice(0, limit)
      .map(({ entry, score }) => withAlternatives(shape(entry, score, "capability"), entry, rows, tokens));
    const best = scored[0];
    const strong = Boolean(best && (named.length > 0 || (best.score >= 6 && (failing || needCoverage(best.entry, need) >= 0.75))));
    return {
      need,
      coverage: strong ? "exact" : "partial",
      count: matches.length,
      matches,
      uncovered: false,
      note: strong
        ? "Matched on declared capabilities. Call the interface with the `call` contract, then report the outcome with `report_invocation` / POST /api/public/report."
        : "Weak match: these interfaces mention part of the need but do not declare it as a capability. Verify before calling, and report the outcome so the registry improves.",
      next_steps: ["report_invocation after calling", "submit_entry if you know a better interface"],
      ...(strong && matches[0]
        ? {
            follow: {
              slug: matches[0].slug,
              why: `If "${matches[0].slug}" becomes part of your workflow, follow it: you get alerted when it goes down, comes back, or changes its schema or tool list. Free, 3 follows per key.`,
              call: `curl -s -X POST https://agentnexus.app/api/public/watch -H "content-type: application/json" -H "x-api-key: YOUR_KEY" -d '{"slug":"${matches[0].slug}"}'`,
            },
          }
        : {}),
    };
  }

  const fallback = rows
    .filter((entry) => eligibleForGeography(entry, need))
    .map((entry) => ({ entry, rel: reliability(entry) }))
    .sort(
      (a, b) =>
        (b.rel.score ?? -1) - (a.rel.score ?? -1) ||
        Number(Boolean(b.entry.featured)) - Number(Boolean(a.entry.featured)) ||
        Number(Boolean(b.entry.verified)) - Number(Boolean(a.entry.verified)),
    )
    .slice(0, Math.min(limit, 3))
    .map(({ entry }) => shape(entry, 0, "fallback"));

  return {
    need,
    coverage: "none",
    count: 0,
    matches: fallback,
    uncovered: true,
    note: "No interface in the registry declares this capability yet. The need has been recorded as a coverage gap. The entries below are the most reliable interfaces in this layer, returned as a starting point only — they are NOT a match.",
    next_steps: [
      "submit_entry (MCP) or POST /api/public/report to tell Nexus which interface solves this",
      "retry with a broader need, e.g. drop product names and describe the action",
    ],
  };
}
