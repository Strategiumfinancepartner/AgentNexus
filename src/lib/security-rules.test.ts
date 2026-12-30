import { describe, expect, it } from "vitest";
import { ENTRY_COLUMNS, SAFE_ENTRY_COLUMNS, creditIdentity, decisionBlock } from "./registry-core";

describe("moderation decision rules", () => {
  it("lets a reviewer decide a pending listing submitted by someone else", () => {
    expect(decisionBlock({ status: "pending", submittedBy: "u2", userId: "u1", isAdmin: false })).toBeNull();
  });
  it("refuses to reverse a listing that was already decided", () => {
    expect(decisionBlock({ status: "approved", submittedBy: "u2", userId: "u1", isAdmin: true })).toMatch(/already decided/);
    expect(decisionBlock({ status: "rejected", submittedBy: null, userId: "u1", isAdmin: false })).toMatch(/already decided/);
  });
  it("refuses a moderator deciding their own listing but allows the administrator", () => {
    expect(decisionBlock({ status: "pending", submittedBy: "u1", userId: "u1", isAdmin: false })).toMatch(/own listing/);
    expect(decisionBlock({ status: "pending", submittedBy: "u1", userId: "u1", isAdmin: true })).toBeNull();
  });
});

describe("private listing columns", () => {
  it("keeps reviewer notes and submitter identity out of signed-in reads", () => {
    for (const c of ["submitted_by", "submitted_by_actor", "review_note"]) {
      expect(ENTRY_COLUMNS.split(", ")).toContain(c);
      expect(SAFE_ENTRY_COLUMNS.split(", ")).not.toContain(c);
    }
  });
});

describe("report bonus identity", () => {
  it("credits only a key or an account, never an address-based caller", () => {
    const id = "1f29adbd-bd1f-43bb-b18b-584440cf059c";
    expect(creditIdentity(`key:${id}`)).toEqual({ column: "api_key_id", id });
    expect(creditIdentity(`user:${id}`)).toEqual({ column: "user_id", id });
    expect(creditIdentity("ip:abcdef")).toBeNull();
    expect(creditIdentity(null)).toBeNull();
  });
});
