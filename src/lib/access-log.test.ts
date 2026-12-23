import { describe, expect, it } from "vitest";
import { surfaceFor } from "./access-log.server";
import { latestOf } from "./segments";

describe("access journal coverage", () => {
  it("logs both MCP doors as the mcp surface", () => {
    expect(surfaceFor("/mcp")).toBe("mcp");
    expect(surfaceFor("/api/public/mcp")).toBe("mcp");
    expect(surfaceFor("/api/public/mcp/")).toBe("mcp");
  });

  it("keeps HTML pages out of the journal", () => {
    expect(surfaceFor("/pricing")).toBeNull();
  });
});

describe("latestOf", () => {
  it("returns the newer of the journal and key timestamps", () => {
    expect(latestOf("2026-12-22T13:21:00Z", "2026-12-23T13:23:00Z")).toBe("2026-12-23T13:23:00Z");
    expect(latestOf("2026-12-23T13:23:00Z", "2026-12-22T13:21:00Z")).toBe("2026-12-23T13:23:00Z");
    expect(latestOf(null, "2026-12-23T13:23:00Z")).toBe("2026-12-23T13:23:00Z");
    expect(latestOf(null, null)).toBeNull();
  });
});
