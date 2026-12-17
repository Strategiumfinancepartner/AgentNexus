import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  quota: vi.fn(),
  read: vi.fn(),
  request: vi.fn(),
}));
vi.mock("@tanstack/react-router", () => ({ createFileRoute: () => (options: unknown) => ({ options }) }));
vi.mock("@tanstack/react-start/server", () => ({ getRequest: mocks.request }));
vi.mock("@/lib/quota.server", async (original) => ({
  ...await original<typeof import("./quota.server")>(), enforceQuota: mocks.quota,
}));
vi.mock("@/lib/telemetry.server", () => ({
  consumeRateLimit: vi.fn(async () => true), requestActor: () => "test",
}));
vi.mock("@/lib/mcp/supabase", () => ({
  PUBLIC_COLUMNS: "slug,name",
  supabaseAnon: () => {
    const query = { select: () => query, eq: () => query, maybeSingle: mocks.read };
    return { from: () => query };
  },
}));

import { Route } from "@/routes/api/public/registry.$slug";
import getEntry from "./mcp/tools/get-entry";
import { handleAnonymousMcpPost } from "./mcp/anonymous.server";

const handlers = (Route as unknown as { options: { server: { handlers: Record<string, (ctx: { params: { slug: string }; request: Request }) => Promise<Response>> } } }).options.server.handlers;
const request = new Request("https://agentnexus.app/api/public/registry/example-api", { headers: { "x-api-key": "test-key" } });
const decision = {
  allowed: true, tier: "free", limit: 1000, used: 1, warning: null,
  headers: { "X-RateLimit-Limit": "1000", "X-RateLimit-Remaining": "999" },
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.quota.mockResolvedValue(decision);
  mocks.read.mockResolvedValue({ data: { slug: "example-api", name: "Example" }, error: null });
  mocks.request.mockReturnValue(request);
});

describe("Detailed machine entry quota", () => {
  it.each(["GET", "POST"])("charges %s exactly once and forwards the caller key", async (method) => {
    const incoming = new Request(request, { method });
    const response = await handlers[method]!({ params: { slug: "example-api" }, request: incoming });
    expect(response.status).toBe(200);
    expect(mocks.quota).toHaveBeenCalledExactlyOnceWith(incoming);
    expect(response.headers.get("X-RateLimit-Remaining")).toBe("999");
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect((await response.json()).entry.slug).toBe("example-api");
  });
  it("blocks HTTP content at exhaustion and invites a free key", async () => {
    mocks.quota.mockResolvedValue({ ...decision, allowed: false, tier: "anon", limit: 100, used: 101 });
    const response = await handlers["GET"]!({ params: { slug: "example-api" }, request });
    expect(response.status).toBe(429);
    const body = await response.json();
    expect(body.entry).toBeUndefined();
    expect(body.how_to_raise).toContain("free API key");
  });
  it("keeps HEAD probes free", async () => {
    const response = await handlers["HEAD"]!({ params: { slug: "example-api" }, request: new Request(request, { method: "HEAD" }) });
    expect(response.status).toBe(200);
    expect(mocks.quota).not.toHaveBeenCalled();
  });
  it("keeps redirects free", async () => {
    const response = await handlers["GET"]!({ params: { slug: "{slug}" }, request });
    expect(response.status).toBe(308);
    expect(mocks.quota).not.toHaveBeenCalled();
  });
  it("allows x-api-key in browser preflight", async () => {
    const response = await handlers["OPTIONS"]!({ params: { slug: "example-api" }, request });
    expect(response.headers.get("Access-Control-Allow-Headers")).toContain("x-api-key");
    expect(mocks.quota).not.toHaveBeenCalled();
  });
  it("charges OAuth get_entry exactly once", async () => {
    const result = await getEntry.handler({ slug: "example-api" }, { isAuthenticated: () => true } as never);
    expect(result.isError).not.toBe(true);
    expect(mocks.quota).toHaveBeenCalledExactlyOnceWith(request);
  });
  it("blocks OAuth get_entry at exhaustion", async () => {
    mocks.quota.mockResolvedValue({ ...decision, allowed: false });
    await expect(getEntry.handler({ slug: "example-api" }, { isAuthenticated: () => true } as never)).rejects.toThrow("Daily quota exceeded");
    expect(mocks.read).not.toHaveBeenCalled();
  });
  it("preserves the approaching-quota warning on OAuth entry reads", async () => {
    const warning = "Quota notice: 900 of 1000 calls used today. See https://agentnexus.app/pricing.";
    mocks.quota.mockResolvedValue({ ...decision, used: 900, warning });
    const result = await getEntry.handler({ slug: "example-api" }, { isAuthenticated: () => true } as never);
    expect(result.content).toContainEqual({ type: "text", text: warning });
    expect(mocks.quota).toHaveBeenCalledTimes(1);
  });
  it("preserves the approaching-quota warning in HTTP entry headers", async () => {
    const warning = "Quota notice: 900 of 1000 calls used today.";
    mocks.quota.mockResolvedValue({ ...decision, used: 900, warning, headers: { ...decision.headers, "X-Nexus-Quota-Warning": warning } });
    const response = await handlers["GET"]!({ params: { slug: "example-api" }, request });
    expect(response.headers.get("X-Nexus-Quota-Warning")).toBe(warning);
  });
  it.each(["/mcp", "/api/public/mcp"])("charges keyed get_entry once on %s, not twice", async (path) => {
    const incoming = new Request(`https://agentnexus.app${path}`, { method: "POST", headers: { "x-api-key": "test-key" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "get_entry", arguments: { slug: "example-api" } } }) });
    const response = await handleAnonymousMcpPost(incoming);
    expect(response.status).toBe(200);
    expect((await response.json()).result.structuredContent.entry.slug).toBe("example-api");
    expect(mocks.quota).toHaveBeenCalledTimes(1);
  });
  it("charges keyless MCP entry reads exactly once", async () => {
    const response = await handleAnonymousMcpPost(new Request("https://agentnexus.app/mcp", { method: "POST", body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "get_entry", arguments: { slug: "example-api" } } }) }));
    expect(response.status).toBe(200);
    expect(mocks.quota).toHaveBeenCalledTimes(1);
  });
  it("blocks MCP entry content when the shared quota is exhausted", async () => {
    mocks.quota.mockResolvedValue({ ...decision, allowed: false });
    const response = await handleAnonymousMcpPost(new Request("https://agentnexus.app/mcp", { method: "POST", body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "get_entry", arguments: { slug: "example-api" } } }) }));
    expect(response.status).toBe(429);
    expect((await response.json()).result).toBeUndefined();
    expect(mocks.read).not.toHaveBeenCalled();
  });
  it.each(["initialize", "server/discover", "ping", "tools/list"])("keeps %s free even at quota exhaustion", async (method) => {
    mocks.quota.mockResolvedValue({ ...decision, allowed: false });
    const response = await handleAnonymousMcpPost(new Request("https://agentnexus.app/mcp", { method: "POST", body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params: {} }) }));
    expect(response.status).toBe(200);
    expect(mocks.quota).not.toHaveBeenCalled();
  });
});