import { describe, it, expect } from "vitest";
import { feedbackSchema, underDailyLimit } from "./feedback";

describe("feedback rules", () => {
  it("feedback needs an outcome", () => {
    expect(feedbackSchema.safeParse({ kind: "feedback" }).success).toBe(false);
    expect(feedbackSchema.safeParse({ kind: "feedback", outcome: "not_found" }).success).toBe(true);
  });
  it("comment is optional and no account or email is required", () => {
    expect(feedbackSchema.safeParse({ kind: "feedback", outcome: "integrated" }).success).toBe(true);
  });
  it("beta interest needs a contact or a message", () => {
    expect(feedbackSchema.safeParse({ kind: "beta" }).success).toBe(false);
    expect(feedbackSchema.safeParse({ kind: "beta", contact: "dev@example.com" }).success).toBe(true);
  });
  it("limits a source to 5 submissions per day", () => {
    expect(underDailyLimit(4)).toBe(true);
    expect(underDailyLimit(5)).toBe(false);
  });
});
