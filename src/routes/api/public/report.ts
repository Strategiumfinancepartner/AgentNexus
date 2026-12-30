import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { consumeRateLimit, recordInvocationReport, requestActor } from "@/lib/telemetry.server";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "content-type",
  "Content-Type": "application/json",
};

const bodySchema = z.object({
  slug: z.string().trim().min(1).max(80),
  outcome: z.enum(["success", "failure"]),
  status_code: z.number().int().min(100).max(599).optional().nullable(),
  error: z.string().trim().max(500).optional().nullable(),
  latency_ms: z.number().int().min(0).max(600_000).optional().nullable(),
});

/**
 * Execution feedback from agents: what happened when they actually called an
 * indexed interface. Feeds the reliability signal that health checks alone
 * cannot see (bad auth contract, wrong shape, silent deprecation).
 */
export const Route = createFileRoute("/api/public/report")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: cors }),
      POST: async ({ request }) => {
        const allowed = await consumeRateLimit("report", requestActor(request), 60, 3600);
        if (!allowed) {
          return new Response(
            JSON.stringify({ error: "Rate limit exceeded: 60 reports per hour." }),
            { status: 429, headers: { ...cors, "Retry-After": "600" } },
          );
        }

        let payload: unknown;
        try {
          payload = await request.json();
        } catch {
          return new Response(JSON.stringify({ error: "Invalid JSON body" }), {
            status: 400,
            headers: cors,
          });
        }

        const parsed = bodySchema.safeParse(payload);
        if (!parsed.success) {
          return new Response(
            JSON.stringify({
              error: "Invalid body",
              expected: {
                slug: "entry slug",
                outcome: "success | failure",
                status_code: "optional int",
                error: "optional string",
                latency_ms: "optional int",
              },
              bonus_rule: "A report earns bonus calls once per listing per day, when the same API key opened that listing in the last 24 hours.",
            }),
            { status: 400, headers: cors },
          );
        }

        // One report per caller per listing per hour, so a single caller
        // cannot flood one listing's reliability signal.
        const actor = requestActor(request);
        if (!(await consumeRateLimit(`report:${parsed.data.slug.toLowerCase()}`, actor, 1, 3600))) {
          return new Response(
            JSON.stringify({ error: "Already reported this listing in the last hour." }),
            { status: 429, headers: { ...cors, "Retry-After": "3600" } },
          );
        }
        const { quotaActor, REPORT_BONUS_CALLS, REPORT_BONUS_MAX } = await import(
          "@/lib/quota.server"
        );
        const result = await recordInvocationReport({
          slug: parsed.data.slug,
          outcome: parsed.data.outcome,
          statusCode: parsed.data.status_code ?? null,
          error: parsed.data.error ?? null,
          latencyMs: parsed.data.latency_ms ?? null,
          source: "api",
          // Bonus calls go only to API keys: anonymous reports are recorded
          // but earn nothing, so fake reports cannot inflate quotas.
          creditActor: await (async () => { const a = await quotaActor(request); return a.startsWith("ip:") ? null : a; })(),
        });
        if (!result.ok) {
          return new Response(JSON.stringify({ error: result.error }), {
            status: 404,
            headers: cors,
          });
        }
        return new Response(
          JSON.stringify({
            success: true,
            bonus_calls_today: result.bonusCalls ?? 0,
            note: `Thanks. A report earns +${REPORT_BONUS_CALLS} calls today (max +${REPORT_BONUS_MAX}) once per listing, when the same API key opened that listing in the last 24 hours. For sustained volume (50,000 calls/day), see https://agentnexus.app/pricing.`,
          }),
          { headers: cors },
        );
      },
    },
  },
});
