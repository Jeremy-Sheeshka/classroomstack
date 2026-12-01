// The Library's linked folders: a teacher's own Teaching folder, read in place and never changed.
// Works with directory objects shaped like the browser's File System Access API (or a test stand-in),
// so the same code can index a folder in the browser or on a self-hosted server later.
import type { Store } from './store.ts';

const MIME: Record<string, string> = {
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml', avif: 'image/avif', bmp: 'image/bmp',
  pdf: 'application/pdf',
  mp3: 'audio/mpeg', wav: 'audio/wav', ogg: 'audio/ogg', m4a: 'audio/mp4', aac: 'audio/aac', flac: 'audio/flac', opus: 'audio/opus',
  mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime', m4v: 'video/x-m4v', ogv: 'video/ogg',
  txt: 'text/plain', csv: 'text/csv', md: 'text/markdown', rtf: 'application/rtf', html: 'text/html', htm: 'text/html',
  doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ppt: 'application/vnd.ms-powerpoint', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  xls: 'application/vnd.ms-excel', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  odt: 'application/vnd.oasis.opendocument.text', odp: 'application/vnd.oasis.opendocument.presentation', ods: 'application/vnd.oasis.opendocument.spreadsheet',
  url: 'application/internet-shortcut', webloc: 'application/x-webloc', desktop: 'application/x-desktop',
  gdoc: 'application/vnd.google-apps.document', gslides: 'application/vnd.google-apps.presentation', gsheet: 'application/vnd.google-apps.spreadsheet',
};
export function mimeFromName(name: string): string {
  if (!name.includes('.')) return 'application/octet-stream';
  return MIME[name.split('.').pop()!.toLowerCase()] ?? 'application/octet-stream';
}

const SKIP = new Set(['thumbs.db', 'desktop.ini', 'node_modules', '$recycle.bin', 'system volume information', '__macosx']);
/** Hidden files, Office lock files and system folders never show in the Library. */
export const shouldIgnore = (name: string) => name.startsWith('.') || name.startsWith('~$') || SKIP.has(name.toLowerCase());

/** cyrb53 (public domain): a fast 53-bit string hash, so ids stay stable and practically never collide. */
function hash53(str: string): string {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}
/** The same file in the same linked folder always gets the same id (favourites and tags survive re-indexing). */
export const linkedFileId = (rootId: string, path: string) => `lf-${rootId.slice(0, 20)}-${hash53(path)}`;

export interface FileEntryLike {
  kind: 'file';
  name: string;
  getFile(): Promise<{ name: string; size: number; lastModified: number; type: string; arrayBuffer(): Promise<ArrayBuffer> }>;
}
export interface DirLike {
  kind: 'directory';
  name: string;
  values(): AsyncIterable<DirLike | FileEntryLike>;
  getDirectoryHandle(name: string): Promise<DirLike>;
  getFileHandle(name: string): Promise<FileEntryLike>;
}
export interface IndexResult { added: number; updated: number; removed: number; total: number; truncated: boolean }

/** Look through a linked folder and bring the Library up to date: new files added, changed ones updated, missing ones removed. */
export async function indexFolder(store: Store, opts: { rootId: string; dir: DirLike; now?: string; limit?: number; maxDepth?: number }): Promise<IndexResult> {
  const now = opts.now ?? new Date().toISOString();
  const limit = opts.limit ?? 20000, maxDepth = opts.maxDepth ?? 12;
  const found: { path: string; folder: string; name: string; size: number; modifiedAt: string; mime: string }[] = [];
  let truncated = false;
  async function walk(d: DirLike, prefix: string, depth: number): Promise<void> {
    for await (const e of d.values()) {
      if (found.length >= limit) { truncated = true; return; }
      if (shouldIgnore(e.name)) continue;
      const path = prefix ? `${prefix}/${e.name}` : e.name;
      if (e.kind === 'directory') { if (depth < maxDepth) await walk(e, path, depth + 1); continue; }
      const f = await e.getFile();
      found.push({ path, folder: '/' + prefix, name: e.name, size: f.size, modifiedAt: new Date(f.lastModified).toISOString(), mime: f.type || mimeFromName(e.name) });
    }
  }
  await walk(opts.dir, '', 0);

  const existing = await store.list('files', { where: { rootId: opts.rootId } });
  const byId = new Map(existing.map((f) => [f.id, f]));
  const result: IndexResult = { added: 0, updated: 0, removed: 0, total: found.length, truncated };
  await store.transaction(async (tx) => {
    const seen = new Set<string>();
    for (const f of found) {
      const id = linkedFileId(opts.rootId, f.path);
      seen.add(id);
      const cur = byId.get(id);
      if (!cur) {
        await tx.insert('files', { id, createdAt: now, updatedAt: now, version: 0, trashedAt: null, name: f.name.slice(0, 255), mime: f.mime, size: f.size, source: 'linked', blobKey: null, rootId: opts.rootId, path: f.path, folder: f.folder, url: null, tags: [], favourite: false, lastUsedAt: null, modifiedAt: f.modifiedAt });
        result.added++;
      } else if (cur.size !== f.size || cur.modifiedAt !== f.modifiedAt) {
        await tx.patch('files', id, { size: f.size, modifiedAt: f.modifiedAt, mime: f.mime }, { now });
        result.updated++;
      }
    }
    if (!truncated) for (const f of existing) if (!seen.has(f.id)) { await tx.remove('files', f.id); result.removed++; }
    await tx.patch('linkedRoots', opts.rootId, { lastIndexedAt: now, entryCount: found.length }, { now });
  });
  return result;
}

/** The bytes of a file inside a linked folder, found by its path. */
export async function readLinked(dir: DirLike, path: string): Promise<Uint8Array> {
  const parts = path.split('/').filter(Boolean);
  let d = dir;
  for (const p of parts.slice(0, -1)) d = await d.getDirectoryHandle(p);
  const f = await (await d.getFileHandle(parts.at(-1)!)).getFile();
  return new Uint8Array(await f.arrayBuffer());
}

const webOnly = (u: string | undefined | null) => {
  if (!u) return null;
  try { const url = new URL(u.trim()); return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null; } catch { return null; }
};
const GOOGLE: Record<string, string> = { gdoc: 'document', gslides: 'presentation', gsheet: 'spreadsheets' };

/** The web address inside a shortcut file (.url, .webloc, .desktop, or a Google Drive .gdoc/.gslides/.gsheet), or null. */
export function parseLinkFile(name: string, text: string): string | null {
  const ext = name.split('.').pop()?.toLowerCase() ?? '';
  if (ext === 'url' || ext === 'desktop') return webOnly(/^\s*URL\s*=\s*(.+)$/im.exec(text)?.[1]);
  if (ext === 'webloc') return webOnly(/<key>URL<\/key>\s*<string>([^<]+)<\/string>/i.exec(text)?.[1]);
  if (GOOGLE[ext]) {
    try {
      const j = JSON.parse(text) as { url?: string; doc_id?: string };
      if (j.url) return webOnly(j.url);
      if (j.doc_id && /^[\w-]+$/.test(j.doc_id)) return `https://docs.google.com/${GOOGLE[ext]}/d/${j.doc_id}/edit`;
    } catch { /* not a Drive shortcut */ }
  }
  return null;
}

/** Rows from a list file: CSV (with quotes) for .csv, otherwise one row per line split on | or tabs. Blank lines are skipped. */
export function parseRows(text: string, name = 'list.txt'): string[][] {
  if (name.toLowerCase().endsWith('.csv')) {
    const rows: string[][] = [];
    let row: string[] = [], cell = '', quoted = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i]!;
      if (quoted) {
        if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
        else if (c === '"') quoted = false;
        else cell += c;
      } else if (c === '"') quoted = true;
      else if (c === ',') { row.push(cell.trim()); cell = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(cell.trim()); cell = '';
        if (row.some(Boolean)) rows.push(row);
        row = [];
      } else cell += c;
    }
    row.push(cell.trim());
    if (row.some(Boolean)) rows.push(row);
    return rows;
  }
  return text.split(/\r?\n/).map((l) => l.split(/\s*[|\t]\s*/).map((c) => c.trim()).filter((c, i) => c || i === 0)).filter((r) => r.length && r[0]);
}
