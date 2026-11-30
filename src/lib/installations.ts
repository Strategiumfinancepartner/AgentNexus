/**
 * Installation-level adoption and retention (KPI definitions v2, 2026-11-30).
 * Pure and browser-safe so every rule is unit-testable.
 *
 * Identity, strongest first (never invented):
 *  - confirmed: signed-in account (user_id) or API key (api_key_id); a key seen with an account folds into it.
 *  - estimated: anonymous, hashed IP + a specific client family (e.g. "claude-code", "workbuddy").
 *  - uncertain: anonymous, hashed IP + a generic client (curl, node, python, empty). Never merged further.
 * An IP alone is never an installation; anonymous traffic from two IPs is never joined.
 */
import { classifyCaller } from "./segments";

export const KPI_VERSION = "v2";
export const KPI_RELIABLE_FROM = "2026-11-30";

export type Confidence = "confirmed" | "estimated" | "uncertain";
export type Interface = "mcp" | "api";
export type Exclusion = "crawler" | "monitor" | "internal" | "burst" | "distributed_scan" | "repetitive_probe";

export type RawEvent = {
  actor: string; // hashed IP actor id, as stored in access_events
  ua: string;
  apiKeyId: string | null;
  userId: string | null;
  surface: string;
  path: string | null;
  at: string; // ISO timestamp
};

const GENERIC = /^(|curl|wget|node|node-fetch|undici|axios|python|python-requests|python-httpx|python-urllib|aiohttp|httpx|go-http-client|okhttp|java|ruby|php|guzzlehttp|deno|bun|libwww-perl|postmanruntime|insomnia|mcp|unknown|-)$/;
const CLI = /(claude-code|claude-cli|opencode|codex|gemini-cli|cursor-agent|aider|cline)/i;

/** Lower-cased product token without version, e.g. "Claude-Code/2.1 (x)" -> "claude-code". */
export function clientFamily(ua: string): string {
  const s = (ua ?? "").trim().toLowerCase();
  if (!s) return "";
  if (s.startsWith("mozilla/")) return "browser";
  const tok = s.split(/[\s/;(]/)[0] ?? "";
  return tok.replace(/[-_.]?v?\d[\d.]*$/, "");
}
export const isGenericClient = (fam: string) => GENERIC.test(fam);
export const isCliClient = (ua: string) => CLI.test(ua ?? "");

/** A useful action: a real search, a listing open or an invocation report. Handshakes, tool lists, catalog dumps and health lookups are not. */
export function usefulKind(surface: string, path: string | null): "search" | "entry" | "report" | null {
  if (surface === "discover") return "search";
  if (surface === "registry.entry") return "entry";
  if (surface === "report") return "report";
  if (surface !== "mcp") return null;
  const op = (path ?? "").split("#")[1] ?? "";
  if (!op.startsWith("tools/call:")) return null;
  const tool = op.slice("tools/call:".length).split("?")[0];
  if (tool === "search_registry" || tool === "discover_capabilities") return "search";
  if (tool === "get_entry") return "entry";
  if (tool === "report_invocation") return "report";
  return null;
}

type Inst = {
  id: string;
  confidence: Confidence;
  actors: Set<string>;
  uas: Set<string>;
  requests: number;
  useful: number;
  days: Set<string>; // useful days
  daysByIf: Record<Interface, Set<string>>;
  cli: boolean;
  paths: Set<string>;
  perMinute: Map<string, number>;
  maxPerMinute: number;
  internal: boolean;
};

export type BuildOptions = {
  today: string; // YYYY-MM-DD (UTC)
  windowStart: string; // first day fully covered by the scan
  isInternal?: (actor: string, ua: string) => boolean;
  burstPerMinute?: number; // useful actions in one minute that mark a scan (default 20)
  distributedIps?: number; // one anonymous client on this many IPs in one day = one distributed scan (default 20)
};

function addDays(day: string, n: number) {
  const t = new Date(day + "T00:00:00Z");
  t.setUTCDate(t.getUTCDate() + n);
  return t.toISOString().slice(0, 10);
}
const weekOf = (day: string) => {
  const t = new Date(day + "T00:00:00Z");
  t.setUTCDate(t.getUTCDate() - ((t.getUTCDay() + 6) % 7));
  return t.toISOString().slice(0, 10);
};

/** Streams events (any order) and builds installation-level KPIs without keeping raw rows. */
export class InstallationTracker {
  private insts = new Map<string, Inst>();
  private keyUser = new Map<string, string>();
  private anonKeys = new Map<string, Set<string>>(); // anon pair -> keys it used
  private famIps = new Map<string, Set<string>>(); // anonymous family|day -> actors
  raw = 0;
  webUseful = 0;
  private webActors = new Set<string>();

  add(e: RawEvent) {
    this.raw++;
    const fam = clientFamily(e.ua);
    const day = e.at.slice(0, 10);
    if (e.apiKeyId && e.userId) this.keyUser.set(e.apiKeyId, e.userId);
    const pair = `${e.actor}|${fam}`;
    let id: string;
    let confidence: Confidence;
    if (e.userId) (id = `user:${e.userId}`), (confidence = "confirmed");
    else if (e.apiKeyId) {
      id = `key:${e.apiKeyId}`;
      confidence = "confirmed";
      let s = this.anonKeys.get(pair);
      if (!s) this.anonKeys.set(pair, (s = new Set()));
      s.add(e.apiKeyId);
    } else {
      id = `anon:${pair}`;
      confidence = isGenericClient(fam) ? "uncertain" : "estimated";
      if (!isGenericClient(fam) && fam !== "browser") {
        const k = `${fam}|${day}`;
        let s = this.famIps.get(k);
        if (!s) this.famIps.set(k, (s = new Set()));
        s.add(e.actor);
      }
    }
    let i = this.insts.get(id);
    if (!i)
      this.insts.set(id, (i = { id, confidence, actors: new Set(), uas: new Set(), requests: 0, useful: 0, days: new Set(), daysByIf: { mcp: new Set(), api: new Set() }, cli: false, paths: new Set(), perMinute: new Map(), maxPerMinute: 0, internal: false }));
    i.actors.add(e.actor);
    if (i.uas.size < 8) i.uas.add(e.ua ?? "");
    i.requests++;
    if (isCliClient(e.ua)) i.cli = true;
    let kind = usefulKind(e.surface, e.path);
    // Browser user-agents are web page views (people or disguised crawlers), tracked apart from MCP/API/CLI adoption.
    if (kind && fam === "browser") {
      this.webUseful++;
      this.webActors.add(e.actor);
      kind = null;
    }
    if (kind) {
      i.useful++;
      i.days.add(day);
      i.daysByIf[e.surface === "mcp" ? "mcp" : "api"].add(day);
      if (i.paths.size < 50) i.paths.add(`${e.surface}:${e.path ?? ""}`);
      const m = e.at.slice(0, 16);
      const n = (i.perMinute.get(m) ?? 0) + 1;
      i.perMinute.set(m, n);
      if (n > i.maxPerMinute) i.maxPerMinute = n;
    }
  }

  private merged(): Inst[] {
    const out = new Map<string, Inst>();
    const into = (target: string, src: Inst) => {
      let t = out.get(target);
      if (!t) {
        out.set(target, { ...src, id: target, confidence: target.startsWith("anon:") ? src.confidence : "confirmed", actors: new Set(src.actors), uas: new Set(src.uas), days: new Set(src.days), daysByIf: { mcp: new Set(src.daysByIf.mcp), api: new Set(src.daysByIf.api) }, paths: new Set(src.paths), perMinute: new Map(src.perMinute) });
        return;
      }
      src.actors.forEach((a) => t!.actors.add(a));
      src.uas.forEach((a) => t!.uas.size < 8 && t!.uas.add(a));
      src.days.forEach((d) => t!.days.add(d));
      src.daysByIf.mcp.forEach((d) => t!.daysByIf.mcp.add(d));
      src.daysByIf.api.forEach((d) => t!.daysByIf.api.add(d));
      src.paths.forEach((p) => t!.paths.size < 50 && t!.paths.add(p));
      for (const [m, n] of src.perMinute) {
        const v = (t.perMinute.get(m) ?? 0) + n;
        t.perMinute.set(m, v);
        if (v > t.maxPerMinute) t.maxPerMinute = v;
      }
      t.requests += src.requests;
      t.useful += src.useful;
      t.cli ||= src.cli;
    };
    for (const i of this.insts.values()) {
      let target = i.id;
      if (target.startsWith("key:")) {
        const u = this.keyUser.get(target.slice(4));
        if (u) target = `user:${u}`;
      } else if (target.startsWith("anon:")) {
        // Same IP + same specific client that used exactly one key: that key's installation.
        const keys = this.anonKeys.get(target.slice(5));
        if (i.confidence === "estimated" && keys && keys.size === 1) {
          const k = [...keys][0]!;
          const u = this.keyUser.get(k);
          target = u ? `user:${u}` : `key:${k}`;
        }
      }
      into(target, i);
    }
    return [...out.values()];
  }

  build(opts: BuildOptions) {
    const burst = opts.burstPerMinute ?? 20;
    const distIps = opts.distributedIps ?? 20;
    const scanFamilies = new Set<string>();
    for (const [k, s] of this.famIps) if (s.size >= distIps) scanFamilies.add(k.split("|")[0]!);

    const all = this.merged();
    const excluded: Record<Exclusion, { installations: number; requests: number }> = {
      crawler: { installations: 0, requests: 0 }, monitor: { installations: 0, requests: 0 }, internal: { installations: 0, requests: 0 },
      burst: { installations: 0, requests: 0 }, distributed_scan: { installations: 0, requests: 0 }, repetitive_probe: { installations: 0, requests: 0 },
    };
    const kept: Inst[] = [];
    const scanGroups = new Set<string>();
    for (const i of all) {
      const ua = [...i.uas].find((u) => u) ?? "";
      let why: Exclusion | null = null;
      const segs = [...i.uas].map((u) => classifyCaller(u, []));
      if (opts.isInternal && [...i.actors].some((a) => [...i.uas].some((u) => opts.isInternal!(a, u)))) why = "internal";
      else if (segs.includes("crawler")) why = "crawler";
      else if (segs.length > 0 && segs.every((s) => s === "monitor")) why = "monitor";
      else if (i.id.startsWith("anon:") && scanFamilies.has(clientFamily(ua))) why = "distributed_scan";
      else if (i.maxPerMinute >= burst) why = "burst";
      else if (i.days.size >= 3 && i.paths.size === 1) why = "repetitive_probe";
      if (why) {
        // A distributed scan is one actor, however many IPs it used.
        if (why === "distributed_scan") {
          const g = clientFamily(ua);
          if (!scanGroups.has(g)) (scanGroups.add(g), excluded[why].installations++);
        } else excluded[why].installations++;
        excluded[why].requests += i.requests;
        continue;
      }
      kept.push(i);
    }

    const usefulInst = kept.filter((i) => i.days.size > 0);
    const usefulRequests = usefulInst.reduce((s, i) => s + i.useful, 0);
    const actors = new Set<string>();
    kept.forEach((i) => i.actors.forEach((a) => actors.add(a)));
    const first = (i: Inst, ds: Set<string> = i.days) => [...ds].sort()[0]!;
    const lastComplete = addDays(opts.today, -1);
    const cohortStart = addDays(opts.windowStart, 7); // 7 quiet days before a "first" useful action

    const retention = (pool: Inst[], days: (i: Inst) => Set<string>) =>
      [1, 3, 7, 14].map((n) => {
        const eligible = pool.filter((i) => days(i).size > 0 && first(i, days(i)) >= cohortStart && addDays(first(i, days(i)), n) <= lastComplete);
        const retained = eligible.filter((i) => [...days(i)].some((d) => d >= addDays(first(i, days(i)), n))).length;
        return { day: n, eligible: eligible.length, retained, rate: eligible.length ? Math.round((retained / eligible.length) * 1000) / 10 : null };
      });

    const histogram = [
      { label: "1 day", n: 0 }, { label: "2 days", n: 0 }, { label: "3-6 days", n: 0 }, { label: "7-13 days", n: 0 }, { label: "14+ days", n: 0 },
    ];
    for (const i of usefulInst) {
      const d = i.days.size;
      histogram[d === 1 ? 0 : d === 2 ? 1 : d < 7 ? 2 : d < 14 ? 3 : 4]!.n++;
    }
    const conf = (c: Confidence) => usefulInst.filter((i) => i.confidence === c).length;
    const last7 = addDays(opts.today, -6);
    const cohorts = new Map<string, { size: number; d1: number; d7: number; d7eligible: boolean; d1eligible: number }>();
    for (const i of usefulInst) {
      const f = first(i);
      if (f < cohortStart) continue;
      const w = weekOf(f);
      let c = cohorts.get(w);
      if (!c) cohorts.set(w, (c = { size: 0, d1: 0, d7: 0, d7eligible: addDays(addDays(w, 6), 7) <= lastComplete, d1eligible: 0 }));
      c.size++;
      if (addDays(f, 1) <= lastComplete) {
        c.d1eligible++;
        if ([...i.days].some((d) => d >= addDays(f, 1))) c.d1++;
      }
      if ([...i.days].some((d) => d >= addDays(f, 7))) c.d7++;
    }

    return {
      version: KPI_VERSION,
      reliableFrom: KPI_RELIABLE_FROM,
      window: { start: opts.windowStart, today: opts.today, cohortStart },
      traffic: {
        rawRequests: this.raw,
        excludedRequests: Object.values(excluded).reduce((s, x) => s + x.requests, 0),
        keptRequests: kept.reduce((s, i) => s + i.requests, 0),
        usefulRequests,
        distinctActors: actors.size,
        webListingViews: this.webUseful,
        webActors: this.webActors.size,
      },
      excluded,
      installations: {
        total: usefulInst.length,
        confirmed: conf("confirmed"),
        estimated: conf("estimated"),
        uncertain: conf("uncertain"),
        mcp: usefulInst.filter((i) => i.daysByIf.mcp.size > 0).length,
        api: usefulInst.filter((i) => i.daysByIf.api.size > 0).length,
        both: usefulInst.filter((i) => i.daysByIf.mcp.size > 0 && i.daysByIf.api.size > 0).length,
        cli: usefulInst.filter((i) => i.cli).length,
        newLast7: usefulInst.filter((i) => first(i) >= last7 && first(i) >= cohortStart).length,
        recurring: usefulInst.filter((i) => i.days.size >= 2).length,
      },
      activeDays: histogram,
      retention: {
        all: retention(usefulInst, (i) => i.days),
        mcp: retention(usefulInst, (i) => i.daysByIf.mcp),
        api: retention(usefulInst, (i) => i.daysByIf.api),
        cli: retention(usefulInst.filter((i) => i.cli), (i) => i.days),
        confirmedOnly: retention(usefulInst.filter((i) => i.confidence === "confirmed"), (i) => i.days),
      },
      cohorts: [...cohorts.entries()].map(([week, c]) => ({ week, ...c })).sort((a, b) => b.week.localeCompare(a.week)),
    };
  }
}

export type InstallationReport = ReturnType<InstallationTracker["build"]>;

export const INSTALLATION_DEFINITIONS: Record<string, string> = {
  raw: "Every logged request in the window, robots included.",
  excluded: "Requests from crawlers, monitors, our own tests, bursts (20+ useful actions in one minute), distributed scans (one anonymous client on 20+ IPs in a day, counted as one actor) and repetitive probes (same single action on 3+ days).",
  useful: "Searches (HTTP discover, MCP search_registry / discover_capabilities), listing opens (HTTP entry, MCP get_entry) and invocation reports. Handshakes, tool lists, bulk exports and health lookups are not useful actions. A search with results is not an integration. Browser page views are counted separately as web, never as MCP/API/CLI adoption.",
  actors: "Distinct hashed IP actors behind kept traffic. Not people, not installations.",
  installations: "Distinct installations with at least one useful action, deduplicated across MCP and API. Confirmed = API key or account; estimated = one IP + a specific client; uncertain = one IP + a generic client (curl, node, python). Anonymous traffic is never joined across IPs.",
  recurring: "Installations with useful actions on 2 or more different UTC days.",
  retention: "J+N: among installations whose first useful action was N+ complete days ago (and after the 7-day quiet period), the share with another useful action on day first+N or later. Installations that have not reached J+N are left out, never counted as lost.",
};
