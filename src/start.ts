import { createStart, createCsrfMiddleware, createMiddleware } from "@tanstack/react-start";

import { renderErrorPage } from "./lib/error-page";
import { attachSupabaseAuth } from "@/integrations/supabase/auth-attacher";

const isLovableInternal = (request?: Request) => {
  if (!request) return false;
  try {
    return new URL(request.url).pathname.startsWith("/lovable/");
  } catch {
    return false;
  }
};

const errorMiddleware = createMiddleware().server(async ({ next }) => {
  try {
    return await next();
  } catch (error) {
    if (error != null && typeof error === "object" && "statusCode" in error) {
      throw error;
    }
    console.error(error);
    return new Response(renderErrorPage(), {
      status: 500,
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  }
});

// Start installs this automatically when src/start.ts is absent; defining the
// file opts out, so re-add it explicitly to keep server functions protected
// from cross-site requests.
const csrfMiddleware = createCsrfMiddleware({
  filter: (ctx: any) =>
    ctx.handlerType === "serverFn" && !isLovableInternal(ctx?.request),
});

/**
 * Records every hit on a machine-facing surface (/mcp, /llms.txt, the public
 * JSON APIs, the well-known manifests). HTML pages are ignored. Best-effort:
 * a logging failure never affects the response.
 */
const accessLogMiddleware = createMiddleware().server(async (ctx: any) => {
  const request: Request | undefined = ctx?.request;
  if (isLovableInternal(request)) return ctx.next();
  let surface: string | null = null;
  if (request) {
    try {
      const { surfaceFor } = await import("./lib/access-log.server");
      const pathname = new URL(request.url).pathname;
      // The site root accepts MCP JSON-RPC POSTs (compatibility fallback):
      // log them as MCP so keyed calls there reach the journal too.
      surface = request.method === "POST" && (pathname === "/" || pathname === "") ? "mcp" : surfaceFor(pathname);
    } catch {
      surface = null;
    }
  }

  let mcpOp: string | null = null;
  if (request && surface === "mcp") {
    try {
      const { mcpOpOf } = await import("./lib/access-log.server");
      mcpOp = await mcpOpOf(request);
    } catch {
      mcpOp = null;
    }
  }

  // Journal the hit in parallel with the handler instead of after it, so the
  // caller waits max(handler, log) rather than their sum (MCPcanary latency).
  const logging =
    request && surface
      ? import("./lib/access-log.server")
          .then(({ logAccess }) => logAccess(request, surface as string, mcpOp))
          .catch(() => undefined)
      : Promise.resolve();

  const [result] = await Promise.all([ctx.next(), logging]);

  if (request && surface) {


    // Failed responses go to their own counter, never mixed with traffic.
    // ctx.next() resolves to either a Response or a wrapper carrying one.
    try {
      const response: any = result?.status != null ? result : result?.response;
      const status: unknown = response?.status;
      if (typeof status === "number" && status >= 400) {
        // Handlers can explain the failure in an internal header; we read it
        // for the log and strip it so callers never see it.
        let detail = "";
        try {
          detail = response.headers?.get("x-nexus-error-detail") ?? "";
          if (detail) response.headers.delete("x-nexus-error-detail");
        } catch {
          detail = "";
        }
        const { logSurfaceError } = await import("./lib/error-log.server");
        await logSurfaceError(request, surface, status, detail);
      }
    } catch {
      // swallow
    }
  }

  return result;
});

/**
 * Refuses every request from an address on the owner's permanent block list.
 * Runs after the access journal, so blocked attempts stay visible there.
 * Fails open: a lookup error never blocks an honest caller.
 */
const blockedCallerMiddleware = createMiddleware().server(async (ctx: any) => {
  const request: Request | undefined = ctx?.request;
  if (request && !isLovableInternal(request)) {
    try {
      const { isPermanentlyBlocked, permanentBlockResponse } = await import(
        "./lib/abuse-guard.server"
      );
      if (isPermanentlyBlocked(request)) return permanentBlockResponse();
    } catch {
      // fail open
    }
  }
  return ctx.next();
});

export const startInstance = createStart(() => ({
  functionMiddleware: [attachSupabaseAuth],
  requestMiddleware: [errorMiddleware, csrfMiddleware, accessLogMiddleware, blockedCallerMiddleware],
}));
