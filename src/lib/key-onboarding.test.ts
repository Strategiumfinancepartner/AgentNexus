import { describe, expect, it } from "vitest";
import { shouldCreateFirstKey, installationOptions, discoverySummary } from "./key-onboarding";

describe("first account key", () => {
  it("creates the first key only after loading and payment confirmation", () => {
    expect(shouldCreateFirstKey(0, false, false)).toBe(true);
    expect(shouldCreateFirstKey(0, true, false)).toBe(false);
    expect(shouldCreateFirstKey(0, false, true)).toBe(false);
  });
  it("never replaces existing or revoked keys automatically", () => {
    expect(shouldCreateFirstKey(1, false, false)).toBe(false);
    expect(shouldCreateFirstKey(5, false, false)).toBe(false);
  });
});

describe("private installation credentials", () => {
  it("uses the specific OpenCode contract rather than a Cursor contract", () => {
    const option = installationOptions("nx_test").find((item) => item.id === "opencode");
    if (!option) throw new Error("Missing OpenCode");
    expect(JSON.parse(option.code)).toEqual({ mcp: { "agent-nexus": { type: "remote", url: "https://agentnexus.app/api/public/mcp", headers: { "x-api-key": "nx_test" }, enabled: true } } });
  });
  it("does not insert a key into the URL used by web connectors", () => {
    const option = installationOptions("nx_test").find((item) => item.id === "chat");
    expect(option?.code).toBe("https://agentnexus.app/api/public/mcp");
  });
});

describe("first discovery confirmation", () => {
  it("reports the number of services found and the single call used", () => {
    expect(discoverySummary({ matches: [{}, {}, {}] }, true)).toBe("Your key works: 3 services found, 1 call used.");
    expect(discoverySummary({ matches: [{}] }, false)).toBe("Discovery works: 1 service found, 1 call used.");
  });
  it("does not claim results when the response has none", () => {
    expect(discoverySummary({}, true)).toBe("Your key works: no service found for this example, 1 call used.");
  });
});
