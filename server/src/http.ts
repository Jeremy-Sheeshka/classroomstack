// Small helpers shared by the routes: JSON errors, the visitor's address, the site's own origin.
import type { Context, MiddlewareHandler } from 'hono';
import { getConnInfo } from '@hono/node-server/conninfo';
import type { z } from 'zod';
import type { Config } from './config.ts';

export type ErrorStatus = 400 | 401 | 403 | 404 | 409 | 413 | 415 | 429 | 500 | 503;
export function apiError(c: Context, status: ErrorStatus, code: string, message: string) {
  return c.json({ error: { code, message } }, status);
}

/** The visitor's IP address (from the proxy's X-Forwarded-For when TRUST_PROXY=1). */
export function clientIp(c: Context, config: Config): string {
  if (config.trustProxy) {
    const fwd = c.req.header('x-forwarded-for');
    if (fwd) return fwd.split(',')[0]!.trim();
  }
  try { return getConnInfo(c).remote.address ?? 'unknown'; } catch { return 'unknown'; }
}

/** The address the app is served from, as the browser sees it. */
export function ownOrigin(c: Context, config: Config): string {
  if (config.baseUrl) return new URL(config.baseUrl).origin;
  const url = new URL(c.req.url);
  if (config.trustProxy) {
    const proto = c.req.header('x-forwarded-proto')?.split(',')[0]?.trim() || url.protocol.replace(':', '');
    const host = c.req.header('x-forwarded-host')?.split(',')[0]?.trim() || c.req.header('host') || url.host;
    return `${proto}://${host}`;
  }
  return url.origin;
}

/**
 * Writes must come from the app's own pages: the browser's Origin header (or Sec-Fetch-Site) has to
 * match. This stops another site from making a signed-in teacher's browser change things (CSRF).
 */
export function sameOriginWrites(config: Config): MiddlewareHandler {
  return async (c, next) => {
    if (c.req.method === 'GET' || c.req.method === 'HEAD' || c.req.method === 'OPTIONS') return next();
    const origin = c.req.header('origin');
    const site = c.req.header('sec-fetch-site');
    const ok = origin ? origin === ownOrigin(c, config) : !site || site === 'same-origin' || site === 'none';
    if (!ok) return apiError(c, 403, 'cross_site', 'That request came from another site.');
    return next();
  };
}

/** Parse a JSON body with a schema, or answer with the first problem in plain words. */
export async function readJson<T>(c: Context, schema: z.ZodType<T>): Promise<T | Response> {
  let body: unknown;
  try { body = await jsonBody(c); } catch (e) { return apiError(c, ((e as { status?: number }).status ?? 400) as ErrorStatus, 'bad_request', (e as Error).message); }
  const r = schema.safeParse(body);
  if (!r.success) return apiError(c, 400, 'invalid', r.error.issues[0]?.message ?? 'Something in that request is not right.');
  return r.data;
}

/** Read a JSON body, or answer 415 when it isn't JSON. */
export async function jsonBody(c: Context): Promise<unknown> {
  if (!(c.req.header('content-type') || '').includes('application/json')) throw Object.assign(new Error('Send JSON.'), { status: 415 });
  try { return await c.req.json(); } catch { throw Object.assign(new Error('That JSON could not be read.'), { status: 400 }); }
}
