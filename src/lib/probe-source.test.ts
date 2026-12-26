import { describe, expect, it } from "vitest";
import { monitorSourceHeaders } from "./probe-source";

describe("monitorSourceHeaders", () => {
  it("marks automated probes sent to the AgentGate pilot host", () => {
    expect(monitorSourceHeaders("https://rustbeltbakehouse.com/mcp")).toEqual({ "x-agentgate-source": "agentnexus-monitor" });
    expect(monitorSourceHeaders("https://www.rustbeltbakehouse.com/agents")).toEqual({ "x-agentgate-source": "agentnexus-monitor" });
  });
  it("sends no marker to any other host or to a non-URL endpoint", () => {
    expect(monitorSourceHeaders("https://example.com/mcp")).toEqual({});
    expect(monitorSourceHeaders("https://rustbeltbakehouse.com.evil.test/mcp")).toEqual({});
    expect(monitorSourceHeaders("npx -y browserdo-mcp")).toEqual({});
  });
});
