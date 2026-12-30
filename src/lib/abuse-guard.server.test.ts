import { createHash } from "crypto";
import { describe, expect, it } from "vitest";

import { isBlockedActor, isPermanentlyBlocked, journalActorFor } from "./abuse-guard.server";

const request = (headers: Record<string, string>) =>
  new Request("https://agentnexus.app/api/public/mcp", { method: "POST", headers });

describe("permanent block list", () => {
  it("blocks the two scripts the owner asked to block on 30 Dec 2026", () => {
    expect(isBlockedActor("ip:f5edc347b45bcd42f4ca53671d24fd01")).toBe(true);
    expect(isBlockedActor("ip:7c1af24717712b8b57d310f55d47ea9e")).toBe(true);
  });

  it("leaves every other caller alone, even with the same client name", () => {
    expect(isBlockedActor("ip:3355703a7c9803988884833ebc44e66f")).toBe(false);
    expect(
      isPermanentlyBlocked(
        request({ "cf-connecting-ip": "203.0.113.7", "user-agent": "python-httpx2/2.18.1" }),
      ),
    ).toBe(false);
  });

  it("identifies a caller the way the access journal does", () => {
    const hash = createHash("sha256").update("203.0.113.7").digest("hex").slice(0, 32);
    expect(
      journalActorFor(request({ "cf-connecting-ip": "203.0.113.7", "x-forwarded-for": "198.51.100.1" })),
    ).toBe(`ip:${hash}`);
  });
});
