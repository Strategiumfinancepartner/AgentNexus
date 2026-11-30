import { describe, it, expect } from "vitest";
import { InstallationTracker, type RawEvent } from "./installations";

const today = "2026-11-30";
const windowStart = "2026-10-31";
const ev = (o: Partial<RawEvent> & { at: string }): RawEvent => ({
  actor: "ip:a", ua: "claude-code/2.0", apiKeyId: null, userId: null, surface: "mcp", path: "/mcp#tools/call:search_registry?q=email", ...o,
});
const run = (evs: RawEvent[]) => {
  const t = new InstallationTracker();
  evs.forEach((e) => t.add(e));
  return t.build({ today, windowStart });
};

describe("installation identity and retention", () => {
  it("same IP returning on several days is one recurring installation", () => {
    const r = run([ev({ at: "2026-11-20T10:00:00Z" }), ev({ at: "2026-11-21T10:00:00Z", path: "/mcp#tools/call:get_entry?slug=x" })]);
    expect(r.installations.total).toBe(1);
    expect(r.installations.recurring).toBe(1);
    expect(r.retention.all.find((x) => x.day === 1)).toMatchObject({ eligible: 1, retained: 1 });
  });

  it("anonymous traffic from a different IP is never joined (counted as a new installation)", () => {
    const r = run([ev({ at: "2026-11-20T10:00:00Z" }), ev({ actor: "ip:b", at: "2026-11-21T10:00:00Z" })]);
    expect(r.installations.total).toBe(2);
    expect(r.installations.recurring).toBe(0);
  });

  it("a key returning from a different IP stays one confirmed installation", () => {
    const r = run([ev({ apiKeyId: "k1", at: "2026-11-20T10:00:00Z" }), ev({ apiKeyId: "k1", actor: "ip:b", at: "2026-11-22T10:00:00Z" })]);
    expect(r.installations).toMatchObject({ total: 1, confirmed: 1, recurring: 1 });
  });

  it("same key on MCP then API counts once in the global total and once per channel", () => {
    const r = run([
      ev({ apiKeyId: "k1", at: "2026-11-20T10:00:00Z" }),
      ev({ apiKeyId: "k1", ua: "curl/8.0", surface: "discover", path: "/api/public/discover", at: "2026-11-21T10:00:00Z" }),
    ]);
    expect(r.installations).toMatchObject({ total: 1, mcp: 1, api: 1, both: 1 });
  });

  it("several clients sharing one IP stay separate installations", () => {
    const r = run([ev({ at: "2026-11-20T10:00:00Z" }), ev({ ua: "opencode/1.0", at: "2026-11-20T11:00:00Z" })]);
    expect(r.installations.total).toBe(2);
  });

  it("a daily monitor is excluded from adoption", () => {
    const days = ["2026-11-20", "2026-11-21", "2026-11-22", "2026-11-23"];
    const r = run(days.map((d) => ev({ ua: "HealthMonitor/1.0", at: `${d}T03:00:00Z` })));
    expect(r.installations.total).toBe(0);
    expect(r.excluded.monitor.installations).toBe(1);
  });

  it("an unnamed client repeating the same single action daily is a repetitive probe", () => {
    const days = ["2026-11-20", "2026-11-21", "2026-11-22"];
    const r = run(days.map((d) => ev({ ua: "", at: `${d}T03:00:00Z` })));
    expect(r.installations.total).toBe(0);
    expect(r.excluded.repetitive_probe.installations).toBe(1);
  });

  it("a new installation that has not reached J+7 is not counted as lost", () => {
    const r = run([ev({ at: "2026-11-27T10:00:00Z" })]);
    const d7 = r.retention.all.find((x) => x.day === 7)!;
    const d1 = r.retention.all.find((x) => x.day === 1)!;
    expect(d7.eligible).toBe(0);
    expect(d1).toMatchObject({ eligible: 1, retained: 0 });
  });

  it("a generic client is labelled uncertain, not merged", () => {
    const r = run([ev({ ua: "node", at: "2026-11-20T10:00:00Z" }), ev({ ua: "node", actor: "ip:z", at: "2026-11-21T10:00:00Z" })]);
    expect(r.installations).toMatchObject({ total: 2, uncertain: 2, confirmed: 0 });
  });

  it("a distributed scan on many IPs is one excluded actor", () => {
    const evs = Array.from({ length: 25 }, (_, n) => ev({ ua: "AgentDiet-A2A/1", actor: `ip:${n}`, at: "2026-11-20T10:00:00Z" }));
    const r = run(evs);
    expect(r.installations.total).toBe(0);
    expect(r.excluded.distributed_scan.installations).toBe(1);
  });

  it("handshakes and tool lists are not useful actions", () => {
    const r = run([ev({ path: "/mcp#initialize", at: "2026-11-20T10:00:00Z" }), ev({ path: "/mcp#tools/list", at: "2026-11-20T10:01:00Z" })]);
    expect(r.installations.total).toBe(0);
    expect(r.traffic.usefulRequests).toBe(0);
  });

  it("browser page views are web traffic, not installations", () => {
    const r = run([ev({ ua: "Mozilla/5.0 (X11)", surface: "registry.entry", path: "/api/public/registry/x", at: "2026-11-20T10:00:00Z" })]);
    expect(r.installations.total).toBe(0);
    expect(r.traffic.webListingViews).toBe(1);
  });
});
