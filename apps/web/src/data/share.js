// Sharing stacks (on a Classroom Stack server): a copy of a stack's screens and widgets, with the
// pictures and files they show, by link or with a team. Opening a share needs no account: anyone
// with the link can add a copy to their own stacks. Linked folders and student lists stay home.
import { publicStackTemplate } from '@classroomstack/core';
import { repo, store } from './repo.js';
import { api } from './account.js';

/** Every file a stack's widgets and backgrounds point at (fileId, fileIds). */
function fileIdsIn(v, out = new Set()) {
  if (Array.isArray(v)) v.forEach((x) => fileIdsIn(x, out));
  else if (v && typeof v === 'object') {
    if (v.kind === 'file' && typeof v.value === 'string') out.add(v.value);
    for (const [k, x] of Object.entries(v)) {
      if (k === 'fileId' && typeof x === 'string') out.add(x);
      else if (k === 'fileIds' && Array.isArray(x)) x.forEach((id) => { if (typeof id === 'string') out.add(id); });
      else fileIdsIn(x, out);
    }
  }
  return out;
}
/** The same structure with file ids swapped through `map`. */
function remapFiles(v, map) {
  if (Array.isArray(v)) return v.map((x) => remapFiles(x, map));
  if (!v || typeof v !== 'object') return v;
  return Object.fromEntries(Object.entries(v).map(([k, x]) => [k,
    (k === 'fileId' || (k === 'value' && v.kind === 'file')) && typeof x === 'string' ? map.get(x) ?? x
    : k === 'fileIds' && Array.isArray(x) ? x.map((id) => map.get(id) ?? id)
    : remapFiles(x, map)]));
}
function toBase64(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
const fromBase64 = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

/** Share a stack: returns its link. `teamId` also puts it in that team's library. */
export async function shareStack(stackId, { title, teamId = null }) {
  const payload = publicStackTemplate(await repo.templates.fromStack(stackId));
  const files = [];
  for (const id of fileIdsIn(payload)) {
    const doc = await store.get('files', id);
    if (!doc || doc.source !== 'stored' || !doc.blobKey) continue; // linked folders and web links stay home
    const bytes = await store.blobs.get(doc.blobKey);
    if (bytes) files.push({ id, name: doc.name, mime: doc.mime, data: toBase64(bytes) });
  }
  const { id } = await api('POST', '/shares', { title, payload, files, teamId });
  return { id, url: `${location.origin}/?share=${id}` };
}

export const openShare = (id) => api('GET', '/shares/' + encodeURIComponent(id));

/** Add a shared stack to this teacher's own stacks, its pictures to their Library. */
export async function addShared(share) {
  const map = new Map();
  for (const f of share.files || []) {
    const doc = await repo.files.add({ name: f.name, mime: f.mime, bytes: fromBase64(f.data) });
    map.set(f.id, doc.id);
  }
  return repo.templates.apply(remapFiles(share.payload, map), { title: share.title });
}

export const myShares = async () => (await api('GET', '/shares')).shares;
export const stopSharing = (id) => api('DELETE', '/shares/' + encodeURIComponent(id));
