// The browser saves its working copy in IndexedDB. Signed-in accounts can also sync it to their server.
import { createRepo, createHistory } from '@classroomstack/core';
import { createDexieStore } from '@classroomstack/core/dexie';

/** ?solo=<tool>: one tool on its own page (the site's tool pages link here). It keeps its own small
 *  database, so trying a tool never touches the teacher's saved stacks, and nothing syncs. */
export const solo = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('solo') : null;

/** The browser's own store, under the change channel and undo history (sync writes to it directly). */
export const base = createDexieStore({ name: solo ? 'classroomstack-solo' : 'classroomstack' });

// Every tab and window of the app hears every change, so a projector window (presenter view) or a
// second tab shows what the teacher does here. Changes made elsewhere arrive marked `remote` and
// aren't sent on again.
const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel(solo ? 'classroomstack-solo-changes' : 'classroomstack-changes') : null;
const remoteListeners = new Set();
if (channel) {
  base.subscribe((e) => {
    if (e.remote) return;
    try { channel.postMessage({ coll: e.coll, id: e.id, kind: e.kind, doc: e.doc }); } catch { /* a document that can't be copied: the other window catches up on its next read */ }
  });
  channel.onmessage = (m) => { const e = { ...m.data, remote: true }; for (const l of remoteListeners) l(e); };
}
export const store = Object.assign(Object.create(base), {
  subscribe(listener) {
    const off = base.subscribe(listener);
    remoteListeners.add(listener);
    return () => { off(); remoteListeners.delete(listener); };
  },
});
export const history = createHistory(store, { limit: 100 });
export const repo = createRepo(history.store);

// Standalone tools keep their rounds separately. A teacher can explicitly reuse a
// workspace roster without copying names, profiles or a stack into the tool's database.
let rosterRepo;
export function savedClassLists() {
  if (!solo) return repo.classLists.list();
  rosterRepo ||= createRepo(createDexieStore({ name: 'classroomstack' }));
  return rosterRepo.classLists.list();
}
