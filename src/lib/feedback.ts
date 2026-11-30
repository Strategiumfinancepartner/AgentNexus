// Client-safe feedback schema and rules.
import { z } from "zod";

export const FEEDBACK_OUTCOMES = ["integrated", "found_not_integrated", "not_found"] as const;
export const OUTCOME_LABELS: Record<(typeof FEEDBACK_OUTCOMES)[number], string> = {
  integrated: "I found and integrated a provider",
  found_not_integrated: "I found a provider but haven't integrated it yet",
  not_found: "I couldn't find what I needed",
};
export const FEEDBACK_DAILY_LIMIT = 5;
export const FEEDBACK_SEEN_KEY = "nexus.feedback.v1";

export const feedbackSchema = z
  .object({
    kind: z.enum(["beta", "feedback"]),
    outcome: z.enum(FEEDBACK_OUTCOMES).optional(),
    comment: z.string().trim().max(2000).optional(),
    contact: z.string().trim().max(200).optional(),
    context: z.string().trim().max(200).optional(),
  })
  .refine((d) => d.kind === "beta" || d.outcome !== undefined, { message: "Pick an outcome" })
  .refine((d) => d.kind === "feedback" || (d.contact ?? "").length > 0 || (d.comment ?? "").length > 0, {
    message: "Leave a contact or a message",
  });

export type FeedbackInput = z.infer<typeof feedbackSchema>;

/** True when this source may still submit today. */
export function underDailyLimit(countLast24h: number) {
  return countLast24h < FEEDBACK_DAILY_LIMIT;
}
