// Sync: the browser keeps its own copy and trades changes with the server.
//   GET  /api/v1/sync/pull?since=N  everything that changed after change number N, oldest first
//   POST /api/v1/sync/push          the browser's changes; each is applied or sent back with a reason
// When the same document changed in two places, the most recent change wins (updatedAt); the losing
// side gets the winner back. Student information (class lists, attendance, behaviour logs) is only
// accepted for a class whose teacher turned on "sync students", and turning it off removes it here.
import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { z } from 'zod';
import { STUDENT_COLLECTIONS, isCollection, parseDoc, type AnyDoc, type CollectionName } from '@classroomstack/core';
import type { Db } from '../db.ts';
import { apiError, readJson } from '../http.ts';
import { requireUser, type AuthVars } from '../auth/routes.ts';
import type { SqlStore } from '../store/sql.ts';
import type { StoreFor } from '../workspaces.ts';
import type { Config } from '../config.ts';
import { entitlements } from '../plans.ts';

const Change = z.object({
  coll: z.string().max(40),
  id: z.string().min(1).max(200),
  doc: z.record(z.string(), z.unknown()).nullable(),
  /** For a removal: when it was removed, so a newer change elsewhere wins. */
  at: z.string().max(40).optional(),
});
const Push = z.object({ changes: z.array(Change).max(500, 'Send at most 500 changes at a time.') });

const STUDENT = new Set<string>(STUDENT_COLLECTIONS);
const time = (iso: unknown) => { const t = Date.parse(String(iso ?? '')); return Number.isFinite(t) ? t : 0; };

/** Remove a class's student information from the server (its teacher stopped syncing it). */
async function forgetStudents(store: SqlStore, classId: string) {
  for (const coll of STUDENT_COLLECTIONS) {
    for (const d of await store.list(coll, { includeTrashed: true, where: { classId } })) await store.remove(coll, d.id);
  }
}

export function syncRoutes({ db, config, stores }: { db: Db; config: Config; stores: StoreFor }) {
  const r = new Hono<AuthVars>();
  r.use('*', requireUser(db));

  r.get('/pull', (c) => {
    const since = Math.max(0, Number.parseInt(c.req.query('since') ?? '0', 10) || 0);
    const limit = Math.min(1000, Math.max(1, Number.parseInt(c.req.query('limit') ?? '500', 10) || 500));
    return c.json(stores(c.var.user.workspaceId).changesSince(since, limit));
  });

  r.post('/push', bodyLimit({ maxSize: 20 * 1024 * 1024, onError: (c) => apiError(c, 413, 'too_big', 'Send fewer changes at a time.') }), async (c) => {
    const body = await readJson(c, Push);
    if (body instanceof Response) return body;
    const store = stores(c.var.user.workspaceId);
    const limit = entitlements(config, db, c.var.user.workspaceId).storageBytes;
    const used = () => { const u = store.usage(); return u.docsBytes + u.filesBytes; };
    // classes first, so a class that starts syncing students arrives before its students do
    const changes = [...body.changes].sort((a, b) => Number(b.coll === 'classes') - Number(a.coll === 'classes'));
    const applied: { coll: string; id: string }[] = [];
    const rejected: { coll: string; id: string; reason: string; message: string; doc: AnyDoc | null }[] = [];
    for (const ch of changes) {
      const reject = (reason: string, message: string, doc: AnyDoc | null = null) => { rejected.push({ coll: ch.coll, id: ch.id, reason, message, doc }); };
      if (!isCollection(ch.coll)) { reject('unknown_collection', `There is no "${ch.coll}" collection.`); continue; }
      const coll: CollectionName = ch.coll;
      const cur = await store.get(coll, ch.id);
      if (ch.doc) {
        if (ch.doc['id'] !== ch.id) { reject('invalid', 'The document\'s id doesn\'t match.'); continue; }
        if (STUDENT.has(coll)) {
          const classId = ch.doc['classId'];
          const cls = typeof classId === 'string' ? await store.get('classes', classId) : undefined;
          if (!cls || !cls.syncStudents) { reject('device_only', 'This class keeps its student information on the teacher\'s computer.'); continue; }
        }
        let doc: AnyDoc;
        try { doc = parseDoc(coll, ch.doc); } catch (e) { reject('invalid', (e as Error).message); continue; }
        if (cur && time(cur.updatedAt) > time(doc.updatedAt)) { reject('stale', 'This was changed more recently somewhere else.', cur); continue; }
        if (limit > 0 && JSON.stringify(doc).length > (cur ? JSON.stringify(cur).length : 0) && used() + JSON.stringify(doc).length > limit) {
          reject('quota', 'Your account is out of space. Delete files you no longer need, or move up a plan.');
          continue;
        }
        await store.put(coll, doc);
        if (coll === 'classes' && cur && (cur as { syncStudents?: boolean }).syncStudents && !(doc as { syncStudents?: boolean }).syncStudents) await forgetStudents(store, doc.id);
      } else {
        if (cur && ch.at && time(cur.updatedAt) > time(ch.at)) { reject('stale', 'This was changed more recently somewhere else.', cur); continue; }
        await store.remove(coll, ch.id);
        if (coll === 'classes') await forgetStudents(store, ch.id);
      }
      applied.push({ coll: ch.coll, id: ch.id });
    }
    return c.json({ applied, rejected, seq: store.lastSeq() });
  });

  return r;
}
