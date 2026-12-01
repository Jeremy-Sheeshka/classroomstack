// Share a stack by link (and with a team, S10): a copy of its screens and widgets, with the pictures
// and files they show, that anyone with the link can preview and add to their own stacks (no
// account needed to open one). Teacher notes never travel in a share, and class lists can't: they
// aren't part of a stack.
//   POST   /api/v1/shares        { title, payload, files }   → { id }    (needs sharing in the plan)
//   GET    /api/v1/shares        my shares
//   DELETE /api/v1/shares/:id    stop sharing
//   GET    /api/v1/shares/:id    open a share (anyone with the link)
import { randomBytes } from 'node:crypto';
import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { z } from 'zod';
import { TemplatePayloadSchema } from '@classroomstack/core';
import type { Config } from '../config.ts';
import type { Db } from '../db.ts';
import { createLimiter } from '../limit.ts';
import { apiError, clientIp, readJson } from '../http.ts';
import { requireUser, type AuthVars } from '../auth/routes.ts';
import { entitlements } from '../plans.ts';

const MAX_BYTES = 30 * 1024 * 1024;
const File = z.object({ id: z.string().min(1).max(100), name: z.string().min(1).max(255), mime: z.string().max(255), data: z.string().max(28 * 1024 * 1024) });
const NewShare = z.object({
  title: z.string().trim().min(1).max(160),
  payload: z.unknown(),
  files: z.array(File).max(200).default([]),
  teamId: z.string().max(100).nullable().default(null),
});

/** A stack's template without the teacher's own notes. */
function withoutNotes(p: z.infer<typeof TemplatePayloadSchema>) {
  return { ...p, stack: { ...p.stack, notes: '' }, screens: p.screens.map((s) => ({ ...s, notes: '' })) };
}

export function shareRoutes({ db, config }: { db: Db; config: Config }) {
  const r = new Hono<AuthVars>();
  const opens = createLimiter({ max: 120, windowMs: 60 * 1000 });

  // Opening a share needs no account (and isn't part of anyone's workspace).
  r.get('/:id', (c) => {
    if (!opens.take(clientIp(c, config))) return apiError(c, 429, 'too_many', 'Too many tries. Wait a minute, then try again.');
    const row = db.prepare('SELECT title, payload, created_at FROM shares WHERE id = ?').get(c.req.param('id')) as { title: string; payload: string; created_at: string } | undefined;
    if (!row) return apiError(c, 404, 'not_found', 'This shared stack isn\'t available any more. Ask whoever shared it for a new link.');
    const { payload, files } = JSON.parse(row.payload) as { payload: unknown; files: unknown[] };
    return c.json({ title: row.title, payload, files, createdAt: row.created_at });
  });

  r.use('*', requireUser(db));

  r.post('/', bodyLimit({ maxSize: MAX_BYTES, onError: (c) => apiError(c, 413, 'too_big', 'That stack is too big to share (30 MB at most, pictures included).') }), async (c) => {
    if (!entitlements(config, db, c.var.user.workspaceId).sharing) return apiError(c, 403, 'pro_needed', 'Sharing stacks comes with Pro.');
    const body = await readJson(c, NewShare);
    if (body instanceof Response) return body;
    const payload = TemplatePayloadSchema.safeParse(body.payload);
    if (!payload.success) return apiError(c, 400, 'invalid', 'That isn\'t a Classroom Stack stack.');
    if (body.teamId && !db.prepare('SELECT 1 FROM team_members WHERE team_id = ? AND user_id = ?').get(body.teamId, c.var.user.id)) {
      return apiError(c, 404, 'not_found', 'That team isn\'t one of yours.');
    }
    const id = randomBytes(16).toString('base64url');
    const stored = JSON.stringify({ payload: withoutNotes(payload.data), files: body.files });
    db.prepare('INSERT INTO shares (id, ws, team_id, title, payload, size, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(id, c.var.user.workspaceId, body.teamId, body.title, stored, stored.length, new Date().toISOString());
    return c.json({ id }, 201);
  });

  r.get('/', (c) => c.json({
    shares: db.prepare('SELECT id, title, team_id AS teamId, size, created_at AS createdAt FROM shares WHERE ws = ? ORDER BY created_at DESC').all(c.var.user.workspaceId),
  }));

  r.delete('/:id', (c) => {
    db.prepare('DELETE FROM shares WHERE id = ? AND ws = ?').run(c.req.param('id'), c.var.user.workspaceId);
    return c.json({ ok: true });
  });

  return r;
}
