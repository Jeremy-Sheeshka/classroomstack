// The Library in the browser: linked Teaching folders (File System Access: Chrome, Edge and
// Chromebooks), files added into the app, and reading any of them. Linked folders are only read.
import { reactive } from 'vue';
import { indexFolder, readLinked, mimeFromName, parseLinkFile } from '@classroomstack/core';
import { store, repo } from './repo.js';
import { act, toast, reportError } from './status.js';
import { t } from '../kit/i18n.js';

export const canLinkFolders = typeof window !== 'undefined' && typeof window.showDirectoryPicker === 'function';
/** indexing: the folder being looked through; reconnect: folders the browser wants permission for again. */
export const library = reactive({ indexing: null, reconnect: {} });

/** One visit to Library, or one file picker. These choices live only in the open tab. */
export function createLibraryBrowse() {
  return reactive({ place: 'all', folder: '/', query: '', kind: 'all', favourites: false, limit: 60, fileId: null });
}

async function handleFor(rootId, { ask = false } = {}) {
  const h = await store.handles.get(rootId);
  if (!h) return null;
  let p = typeof h.queryPermission === 'function' ? await h.queryPermission({ mode: 'read' }) : 'granted';
  if (p !== 'granted' && ask && typeof h.requestPermission === 'function') p = await h.requestPermission({ mode: 'read' });
  library.reconnect = { ...library.reconnect, [rootId]: p !== 'granted' };
  return p === 'granted' ? h : null;
}

/** Ask the teacher to pick a folder, remember it, and index it. */
export async function linkFolder() {
  let handle;
  try { handle = await window.showDirectoryPicker({ id: 'teaching-folder', mode: 'read' }); }
  catch (e) { if (e.name !== 'AbortError') reportError(e); return null; }
  const root = await act(null, () => repo.files.linkRoot({ name: handle.name }));
  if (!root) return null;
  await store.handles.put(root.id, handle);
  await reindex(root.id);
  return root;
}
/** Browsers ask again for each new visit: this has to run from a tap. */
export async function reconnect(rootId) {
  const h = await handleFor(rootId, { ask: true });
  if (h) await reindex(rootId);
  return !!h;
}
export async function reindex(rootId) {
  const h = await handleFor(rootId);
  if (!h) return null;
  library.indexing = rootId;
  try {
    const r = await indexFolder(store, { rootId, dir: h });
    if (r.truncated) toast(t('library.truncated', { n: r.total }), { kind: 'info' });
    return r;
  } catch (e) { reportError(e); return null; }
  finally { library.indexing = null; }
}
/** Check every linked folder (on opening the Library): quietly re-index the ones still allowed. */
export async function refreshAll() {
  for (const r of await repo.files.roots()) await reindex(r.id);
}
export async function unlinkFolder(rootId) {
  await act(null, () => repo.files.unlinkRoot(rootId));
  await store.handles.delete(rootId);
}

/** The bytes of any file: stored in the app, or read from its linked folder. */
export async function fileBytes(doc) {
  if (!doc) return undefined;
  if (doc.source === 'stored') return repo.files.bytes(doc.id);
  if (doc.source === 'linked') {
    const h = await handleFor(doc.rootId);
    if (!h) { const e = new Error('reconnect'); e.name = 'ReconnectNeeded'; e.rootId = doc.rootId; throw e; }
    return readLinked(h, doc.path);
  }
  return undefined;
}

/** Copy files the teacher chose into the app (they then work offline and on any visit). */
export async function addFiles(files, { folder = '/' } = {}) {
  const added = [];
  for (const f of files) {
    const bytes = new Uint8Array(await f.arrayBuffer());
    const rel = f.webkitRelativePath ? '/' + f.webkitRelativePath.split('/').slice(0, -1).join('/') : folder;
    const doc = await act(null, () => repo.files.add({ name: f.name, mime: f.type || mimeFromName(f.name), bytes, folder: rel || '/' }));
    if (doc) added.push(doc);
  }
  return added;
}
export async function addLink(name, url) {
  return act(null, () => repo.files.addLink({ name, url }));
}

/** Where a file can be opened on its own (a link, a shortcut's address, or the file in a new tab). */
export async function openFile(doc) {
  if (doc.source === 'link') return window.open(doc.url, '_blank', 'noopener');
  const bytes = await fileBytes(doc);
  if (!bytes) return null;
  const shortcut = /\.(url|webloc|desktop|gdoc|gslides|gsheet)$/i.test(doc.name) && parseLinkFile(doc.name, new TextDecoder().decode(bytes));
  if (shortcut) return window.open(shortcut, '_blank', 'noopener');
  const url = URL.createObjectURL(new Blob([bytes], { type: doc.mime }));
  const a = document.createElement('a');
  a.href = url;
  if (/^(image|audio|video)\/|pdf$|^text\/plain$/.test(doc.mime)) a.target = '_blank'; else a.download = doc.name;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  return true;
}
