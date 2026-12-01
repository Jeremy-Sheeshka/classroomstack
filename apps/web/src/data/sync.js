// Sync between this browser and the teacher's account on a server. The browser always works on its
// own copy (IndexedDB), so a lesson never stops for a dropped connection:
//   - every change made here is written down in an outbox (this file's own small database);
//   - one tab at a time (a Web Lock) sends the outbox and fetches what changed elsewhere;
//   - when the same thing changed in two places, the most recent change wins on both sides;
//   - files upload before the document that uses them, and download the first time they're needed;
//   - student information (class lists, attendance, behaviour logs) is sent only for a class whose
//     teacher turned on "sync students"; linked folders belong to this computer and never leave it.
// A browser is linked to one account's workspace. Work from another account is never mixed in.
import { watch, watchEffect } from 'vue';
import { Dexie } from 'dexie';
import { COLLECTIONS, STUDENT_COLLECTIONS, isCollection } from '@classroomstack/core';
import { store, base } from './repo.js';
import { account, api, ApiError, sessionEnded, sync } from './account.js';

const db = new Dexie('classroomstack-sync');
db.version(1).stores({ outbox: 'key', kv: 'k' });
const kvGet = async (k, fallback = null) => { const r = await db.kv.get(k); return r ? r.v : fallback; };
const kvSet = (k, v) => db.kv.put({ k, v });

const STUDENT = new Set(STUDENT_COLLECTIONS);
const DEVICE_ONLY = new Set(['linkedRoots']);
const ALL = Object.keys(COLLECTIONS);
const keyOf = (coll, id) => coll + '\u0000' + id;
/** Set while this browser is linked to an account, so the app loads sync even when it starts offline. */
export const LINKED = 'classroomstack.linked';
const time = (iso) => { const t = Date.parse(iso || ''); return Number.isFinite(t) ? t : 0; };

// ---- the outbox: what changed here and hasn't reached the account yet

let linkedTo = null; // the workspace this browser's copy belongs to
const applying = new Set(); // documents being written from the server (not new local changes)
let paused = false;

store.subscribe((e) => {
  if (e.remote || paused || !linkedTo || DEVICE_ONLY.has(e.coll)) return;
  const k = keyOf(e.coll, e.id);
  if (applying.has(k)) return;
  db.outbox.put({ key: k, coll: e.coll, id: e.id, at: new Date().toISOString(), removed: e.kind === 'remove', classId: (e.doc && e.doc.classId) || null })
    .then(countPending, () => {});
  soon(1500);
});

async function countPending() { sync.pending = await db.outbox.count(); }

/** Write something that came from the server without putting it back in the outbox. */
async function applyRemote(coll, id, write) {
  const k = keyOf(coll, id);
  applying.add(k);
  try { await write(); } finally { applying.delete(k); }
}

// ---- files: up before the document that uses them, down the first time they're needed

const localBlobGet = base.blobs.get.bind(base.blobs);
const localBlobPut = base.blobs.put.bind(base.blobs);
base.blobs.get = async (key) => {
  const local = await localBlobGet(key);
  if (local || !linkedTo || account.status !== 'signed-in') return local;
  try {
    const res = await fetch('/api/v1/files/' + encodeURIComponent(key), { credentials: 'same-origin' });
    if (!res.ok) return undefined;
    const bytes = new Uint8Array(await res.arrayBuffer());
    await localBlobPut(key, bytes);
    await kvSet('up:' + key, true);
    return bytes;
  } catch { return undefined; }
};

async function uploadFileOf(doc) {
  if (doc.source !== 'stored' || !doc.blobKey || (await kvGet('up:' + doc.blobKey))) return;
  const bytes = await localBlobGet(doc.blobKey);
  if (!bytes) return; // not on this computer: it's already in the account
  const res = await fetch('/api/v1/files/' + encodeURIComponent(doc.blobKey), { method: 'PUT', credentials: 'same-origin', headers: { 'content-type': doc.mime || 'application/octet-stream' }, body: bytes });
  if (res.status === 401) throw new ApiError(401, 'signed_out', '');
  if (!res.ok) {
    const j = await res.json().catch(() => null);
    throw new ApiError(res.status, (j && j.error && j.error.code) || 'upload_failed', (j && j.error && j.error.message) || '');
  }
  await kvSet('up:' + doc.blobKey, true);
}

// ---- sending and fetching

/** Does this document stay on this computer? (Student information of a class that doesn't sync it.) */
async function staysHome(coll, doc, entry) {
  if (DEVICE_ONLY.has(coll)) return true;
  if (coll === 'files' && doc && doc.source === 'linked') return true;
  if (!STUDENT.has(coll)) return false;
  const classId = (doc && doc.classId) || entry.classId;
  const cls = classId ? await store.get('classes', classId) : undefined;
  return !(cls && cls.syncStudents);
}

async function pushOnce() {
  const entries = await db.outbox.limit(200).toArray();
  if (!entries.length) return false;
  const changes = [], sent = new Map();
  for (const en of entries) {
    const doc = en.removed ? undefined : await store.get(en.coll, en.id);
    if (await staysHome(en.coll, doc, en)) { await db.outbox.delete(en.key); continue; }
    if (doc && en.coll === 'files') await uploadFileOf(doc);
    changes.push(doc ? { coll: en.coll, id: en.id, doc } : { coll: en.coll, id: en.id, doc: null, at: en.at });
    sent.set(en.key, en.at);
  }
  // A class that has just started syncing students sends the students it already has (once).
  let more = false;
  for (const ch of changes) {
    if (ch.coll !== 'classes' || !ch.doc) continue;
    const flag = 'students:' + ch.id;
    if (ch.doc.syncStudents && !(await kvGet(flag))) {
      const at = new Date().toISOString();
      for (const coll of STUDENT_COLLECTIONS) {
        for (const d of await store.list(coll, { includeTrashed: true, where: { classId: ch.id } })) await db.outbox.put({ key: keyOf(coll, d.id), coll, id: d.id, at, removed: false, classId: ch.id });
      }
      await kvSet(flag, true);
      more = true;
    } else if (!ch.doc.syncStudents && (await kvGet(flag))) await kvSet(flag, false);
  }
  if (changes.length) {
    const r = await api('POST', '/sync/push', { changes });
    for (const x of r.rejected) {
      if (x.reason === 'stale' && x.doc && isCollection(x.coll)) await applyRemote(x.coll, x.id, () => store.put(x.coll, x.doc));
      else if (x.reason !== 'stale') console.warn('[classroomstack] sync: not accepted', x.coll, x.id, x.reason, x.message);
    }
  }
  // done with what was sent, unless it changed again meanwhile
  for (const [key, at] of sent) { const cur = await db.outbox.get(key); if (cur && cur.at === at) await db.outbox.delete(key); }
  return more || entries.length === 200;
}

async function pullOnce() {
  const since = await kvGet('seq', 0);
  const r = await api('GET', '/sync/pull?since=' + since);
  for (const ch of r.changes) {
    if (!isCollection(ch.coll) || DEVICE_ONLY.has(ch.coll)) continue;
    const pending = await db.outbox.get(keyOf(ch.coll, ch.id));
    const local = await store.get(ch.coll, ch.id);
    if (!ch.doc) {
      if (local && !pending) await applyRemote(ch.coll, ch.id, () => store.remove(ch.coll, ch.id));
      continue;
    }
    if (local && time(local.updatedAt) > time(ch.doc.updatedAt)) continue; // ours is newer: it's on its way up
    if (local && local.updatedAt === ch.doc.updatedAt && local.version === ch.doc.version) continue; // already here
    await applyRemote(ch.coll, ch.id, () => store.put(ch.coll, ch.doc));
    if (pending && time(pending.at) <= time(ch.doc.updatedAt)) await db.outbox.delete(pending.key);
  }
  await kvSet('seq', r.seq);
  return r.more;
}

// ---- running: one tab at a time, soon after a change, every half minute, and when back online

let leader = typeof navigator === 'undefined' || !navigator.locks;
let running = false, again = false, timer = null, failures = 0;

function soon(ms = 0) {
  clearTimeout(timer);
  sync.queued = true;
  timer = setTimeout(() => { sync.queued = false; runSync(); }, ms);
}

export async function runSync() {
  if (!leader || !linkedTo || account.status !== 'signed-in' || sync.decision) return;
  if (running) { again = true; return; }
  running = true;
  sync.status = 'syncing';
  try {
    do {
      again = false;
      while (await pushOnce()) { /* more to send */ }
      while (await pullOnce()) { /* more to fetch */ }
    } while (again);
    failures = 0;
    Object.assign(sync, { status: 'synced', lastSyncedAt: new Date().toISOString() });
    account.offline = false;
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) { sessionEnded(); sync.status = 'off'; }
    else if (e instanceof ApiError) { sync.status = 'error'; console.error('[classroomstack] sync', e); }
    else { sync.status = 'offline'; account.offline = true; }
    failures++;
    if (sync.status !== 'off') soon(Math.min(60_000, 5000 * failures));
  } finally {
    running = false;
    countPending();
  }
}

// ---- linking this browser to the signed-in account

// The settings document is made with defaults the first time the app opens, so it isn't "work".
const isWork = (coll) => !DEVICE_ONLY.has(coll) && coll !== 'settings';
async function localDocs() {
  let n = 0;
  for (const coll of ALL) if (isWork(coll)) n += (await store.list(coll, { includeTrashed: true })).length;
  return n;
}

/** Put everything on this computer in the outbox (its first sync with an account). */
async function sendEverything() {
  const at = new Date().toISOString();
  for (const coll of ALL) {
    if (DEVICE_ONLY.has(coll)) continue;
    const docs = (await store.list(coll, { includeTrashed: true })).filter((d) => coll !== 'settings' || d.version > 1);
    await db.outbox.bulkPut(docs.map((d) => ({ key: keyOf(coll, d.id), coll, id: d.id, at, removed: false, classId: d.classId || null })));
  }
}

/** Remove everything from this browser (for another account, or a shared computer). */
export async function clearThisBrowser() {
  paused = true;
  try {
    await store.transaction(async (tx) => {
      for (const coll of ALL) for (const d of await tx.list(coll, { includeTrashed: true })) await tx.remove(coll, d.id);
      for (const k of await tx.blobs.keys()) await tx.blobs.delete(k);
    });
    await db.outbox.clear();
    await db.kv.clear();
    linkedTo = null;
    try { localStorage.removeItem(LINKED); } catch { /* private window */ }
  } finally { paused = false; }
  await countPending();
}

/** Forget the account link (it was deleted): the work stays in this browser, as in Free mode. */
export async function unlink() {
  await db.outbox.clear();
  await db.kv.clear();
  linkedTo = null;
  sync.status = 'off';
  await countPending();
}

async function link(workspaceId) {
  // Settings this computer never changed (still the defaults) give way to the account's.
  const s = await store.get('settings', 'settings');
  if (s && s.version <= 1) {
    paused = true;
    try { await store.put('settings', { ...s, updatedAt: new Date(0).toISOString() }); } finally { paused = false; }
  }
  linkedTo = workspaceId;
  await kvSet('workspace', workspaceId);
  await kvSet('seq', 0);
  try { localStorage.setItem(LINKED, workspaceId); } catch { /* private window */ }
}

/** Called once the account is known: link this browser, or ask the teacher first. */
export async function connect() {
  if (account.status !== 'signed-in' || !account.workspaceId) return;
  const ws = account.workspaceId;
  const mine = await kvGet('workspace');
  if (mine === ws) { linkedTo = ws; return runSync(); }
  if (mine && mine !== ws) { sync.decision = 'other-account'; return; }
  const n = await localDocs();
  if (!n) { await link(ws); return runSync(); }
  // This computer has work and has never synced. If the account is empty, it all goes up.
  let accountEmpty = false;
  try { accountEmpty = (await api('GET', '/sync/pull?since=0&limit=1')).changes.length === 0; } catch { return; }
  if (accountEmpty) { await link(ws); await sendEverything(); return runSync(); }
  Object.assign(sync, { decision: 'merge', localCount: n });
}

/** The teacher's answer: 'add' (put this computer's work in the account too), 'replace' (use only the
 *  account's work here), 'switch' (remove another account's work from this browser), or 'cancel'. */
export async function decide(answer) {
  const ws = account.workspaceId;
  if (answer === 'add') { await link(ws); await sendEverything(); }
  if (answer === 'replace' || answer === 'switch') { await clearThisBrowser(); await link(ws); }
  sync.decision = null;
  if (answer !== 'cancel') await runSync();
}

/** Start: pick up an earlier link, take the sync lock, and keep syncing while the app is open. */
export async function startSync() {
  linkedTo = await kvGet('workspace');
  await countPending();
  if (!leader) {
    navigator.locks.request('classroomstack-sync', () => new Promise(() => { leader = true; soon(0); })); // held until this tab closes
  }
  setInterval(() => { if (document.visibilityState === 'visible') runSync(); }, 30_000);
  watch(() => account.status, (s) => { if (s === 'signed-in') connect(); });
  // <html data-sync-state="idle|busy">: whether every change here has reached the account (tests wait on it)
  watchEffect(() => { document.documentElement.dataset.syncState = sync.status === 'syncing' || sync.queued || sync.pending > 0 ? 'busy' : 'idle'; });
  window.addEventListener('online', () => soon(0));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') soon(0); });
}
