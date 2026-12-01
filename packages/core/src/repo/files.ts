// The teacher's files: stored in this app (bytes in the blob store), or links to the web.
// Linked folders (File System Access) come in L02 and use the same FileDoc shape with source 'linked'.
import type { FileDoc } from '../schemas.ts';
import { NotFoundError } from '../errors.ts';
import type { Ctx } from './context.ts';

export type FileKind = 'image' | 'pdf' | 'audio' | 'video' | 'document' | 'link' | 'other';

export function kindOf(f: Pick<FileDoc, 'mime' | 'name' | 'source'>): FileKind {
  if (f.source === 'link') return 'link';
  const m = f.mime || '';
  const ext = (f.name.split('.').pop() || '').toLowerCase();
  if (m.startsWith('image/') || ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'avif'].includes(ext)) return 'image';
  if (m === 'application/pdf' || ext === 'pdf') return 'pdf';
  if (m.startsWith('audio/') || ['mp3', 'wav', 'ogg', 'm4a', 'aac', 'flac', 'opus'].includes(ext)) return 'audio';
  if (m.startsWith('video/') || ['mp4', 'webm', 'mov', 'm4v', 'ogv'].includes(ext)) return 'video';
  if (['doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx', 'odt', 'odp', 'ods', 'txt', 'csv', 'rtf', 'md'].includes(ext)) return 'document';
  return 'other';
}

export function filesRepo(ctx: Ctx) {
  const { store } = ctx;

  async function list(q: { folder?: string; kind?: FileKind; favourites?: boolean; rootId?: string | null } = {}): Promise<FileDoc[]> {
    const where = q.folder !== undefined ? { folder: q.folder } : undefined;
    return (await store.list('files', where ? { where } : undefined))
      .filter((f) => (q.kind ? kindOf(f) === q.kind : true) && (q.favourites ? f.favourite : true) && (q.rootId !== undefined ? f.rootId === q.rootId : true))
      .sort((a, b) => a.name.localeCompare(b.name, 'en-CA', { numeric: true }));
  }

  async function add(input: { name: string; mime?: string; bytes: Uint8Array; folder?: string; tags?: string[] }): Promise<FileDoc> {
    const m = ctx.meta();
    const blobKey = 'file-' + m.id;
    return store.transaction(async (tx) => {
      await tx.blobs.put(blobKey, input.bytes);
      return tx.insert('files', {
        ...m, name: input.name.slice(0, 255), mime: input.mime || 'application/octet-stream', size: input.bytes.length,
        source: 'stored', blobKey, rootId: null, path: null, folder: input.folder || '/', url: null, tags: input.tags || [], favourite: false, lastUsedAt: null, modifiedAt: null,
      });
    });
  }

  async function addLink(input: { name: string; url: string; folder?: string }): Promise<FileDoc> {
    return store.insert('files', {
      ...ctx.meta(), name: input.name.slice(0, 255) || input.url, mime: 'text/uri-list', size: 0, source: 'link', blobKey: null, rootId: null, path: null,
      folder: input.folder || '/', url: input.url, tags: [], favourite: false, lastUsedAt: null, modifiedAt: null,
    });
  }

  async function bytes(id: string): Promise<Uint8Array | undefined> {
    const f = await store.get('files', id);
    if (!f) throw new NotFoundError(`file ${id} not found`);
    return f.blobKey ? store.blobs.get(f.blobKey) : undefined;
  }

  async function update(id: string, patch: Partial<Pick<FileDoc, 'name' | 'folder' | 'tags' | 'favourite' | 'lastUsedAt'>>) {
    return store.patch('files', id, patch, { now: ctx.now() });
  }

  async function trash(id: string) {
    return store.patch('files', id, { trashedAt: ctx.now() }, { now: ctx.now() });
  }

  /** A linked folder (its handle is kept by the browser driver; files arrive with indexFolder). */
  async function linkRoot(input: { name: string; kind?: 'fs-access' | 'server' }) {
    return store.insert('linkedRoots', { ...ctx.meta(), name: input.name.slice(0, 255) || 'Folder', kind: input.kind ?? 'fs-access', lastIndexedAt: null, entryCount: 0 });
  }
  const roots = async () => (await store.list('linkedRoots')).sort((a, b) => a.name.localeCompare(b.name));
  /** Forget a linked folder and its files (the folder itself is never touched). */
  async function unlinkRoot(id: string) {
    await store.transaction(async (tx) => {
      for (const f of await tx.list('files', { where: { rootId: id }, includeTrashed: true })) await tx.remove('files', f.id);
      await tx.remove('linkedRoots', id);
    });
  }

  return { list, get: (id: string) => store.get('files', id), add, addLink, bytes, update, trash, linkRoot, roots, unlinkRoot };
}
