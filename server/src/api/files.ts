// Files (the Library's pictures, PDFs, sounds and videos), one workspace at a time.
//   GET    /api/v1/files        list them
//   PUT    /api/v1/files/:key   upload (the body is the file; Content-Type is its type)
//   GET    /api/v1/files/:key   download
//   DELETE /api/v1/files/:key
// Files come back with their own type and nosniff; anything that isn't a picture, sound, video, PDF or
// plain text downloads instead of opening, and SVG opens in a sandbox where scripts can't run.
import { createReadStream } from 'node:fs';
import { Readable } from 'node:stream';
import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import type { Config } from '../config.ts';
import type { Db } from '../db.ts';
import { apiError } from '../http.ts';
import { requireUser, type AuthVars } from '../auth/routes.ts';
import type { StoreFor } from '../workspaces.ts';
import { entitlements } from '../plans.ts';

const KEY = /^[A-Za-z0-9._-]{1,200}$/;
const TYPE = /^[a-z0-9][a-z0-9!#$&^_.+-]*\/[a-z0-9][a-z0-9!#$&^_.+-]*$/i;
const INLINE = /^(image\/(png|jpeg|gif|webp|avif|bmp)|image\/svg\+xml|audio\/[\w.+-]+|video\/[\w.+-]+|application\/pdf|text\/plain)$/i;
export const SVG_CSP = "sandbox; default-src 'none'; img-src data:; style-src 'unsafe-inline'";

export function fileRoutes({ db, config, stores }: { db: Db; config: Config; stores: StoreFor }) {
  const r = new Hono<AuthVars>();
  r.use('*', requireUser(db));

  r.get('/', (c) => c.json({ files: stores(c.var.user.workspaceId).files() }));

  r.put('/:key', bodyLimit({ maxSize: config.maxUploadBytes, onError: (c) => apiError(c, 413, 'too_big', `That file is bigger than ${Math.round(config.maxUploadBytes / 1024 / 1024)} MB.`) }), async (c) => {
    const key = c.req.param('key');
    if (!KEY.test(key)) return apiError(c, 400, 'bad_key', 'That file name can\'t be used.');
    const header = (c.req.header('content-type') || '').split(';')[0]!.trim();
    const type = TYPE.test(header) ? header.toLowerCase() : 'application/octet-stream';
    const data = new Uint8Array(await c.req.arrayBuffer());
    const store = stores(c.var.user.workspaceId);
    const limit = entitlements(config, db, c.var.user.workspaceId).storageBytes;
    if (limit > 0) {
      const u = store.usage();
      if (u.docsBytes + u.filesBytes - (store.fileInfo(key)?.size ?? 0) + data.length > limit) {
        return apiError(c, 413, 'quota', 'Your account is out of space. Delete files you no longer need, or move up a plan.');
      }
    }
    await store.putFile(key, data, type);
    return c.json({ key, size: data.length, type }, 201);
  });

  r.get('/:key', (c) => {
    const key = c.req.param('key');
    const store = stores(c.var.user.workspaceId);
    const info = KEY.test(key) ? store.fileInfo(key) : undefined;
    if (!info) return apiError(c, 404, 'not_found', 'That file isn\'t here.');
    c.header('Content-Type', info.type);
    c.header('Content-Length', String(info.size));
    c.header('Cache-Control', 'private, no-cache');
    c.header('Content-Disposition', INLINE.test(info.type) ? 'inline' : 'attachment');
    if (info.type === 'image/svg+xml') c.header('Content-Security-Policy', SVG_CSP);
    return c.body(Readable.toWeb(createReadStream(store.filePath(key))) as ReadableStream);
  });

  r.delete('/:key', async (c) => {
    const key = c.req.param('key');
    if (!KEY.test(key)) return apiError(c, 400, 'bad_key', 'That file name can\'t be used.');
    await stores(c.var.user.workspaceId).blobs.delete(key);
    return c.json({ ok: true });
  });

  return r;
}

export function usageRoute({ db, config, stores }: { db: Db; config: Config; stores: StoreFor }) {
  const r = new Hono<AuthVars>();
  r.use('*', requireUser(db));
  r.get('/', (c) => {
    const e = entitlements(config, db, c.var.user.workspaceId);
    return c.json({ ...stores(c.var.user.workspaceId).usage(), quotaBytes: e.storageBytes || null, plan: e.plan });
  });
  return r;
}
