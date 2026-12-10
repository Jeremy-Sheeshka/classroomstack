// Backups: one .zip with every document and file. The same format works in every mode
// (browser and self-host), so a teacher can always take their work with them.
//   manifest.json            { format, version, createdAt, app, counts, blobs }
//   data/<collection>.json   array of documents (trashed ones included, so undo history survives)
//   blobs/<key>              file bytes (images, PDFs, sounds...)
import { zipSync, unzipSync, strToU8, strFromU8 } from 'fflate';
import { COLLECTIONS, isCollection, parseDoc, type CollectionName } from './schemas.ts';
import { ValidationError } from './errors.ts';
import type { AnyDoc, Store } from './store.ts';

export const BACKUP_FORMAT = 'classroomstack-backup';
export const BACKUP_VERSION = 1;

export interface BackupManifest {
  format: string;
  version: number;
  createdAt: string;
  app?: { version: string };
  counts: Record<string, number>;
  blobs?: number;
}

export interface ImportResult {
  added: number;
  updated: number;
  skipped: number;
  removed: number;
  blobs: number;
  manifest: BackupManifest;
}

const COLLECTION_NAMES = Object.keys(COLLECTIONS) as CollectionName[];

export async function exportBackup(store: Store, opts: { appVersion?: string; now?: string } = {}): Promise<Uint8Array> {
  const files: Record<string, Uint8Array> = {};
  const counts: Record<string, number> = {};
  for (const coll of COLLECTION_NAMES) {
    const docs = await store.list(coll, { includeTrashed: true });
    counts[coll] = docs.length;
    files[`data/${coll}.json`] = strToU8(JSON.stringify(docs));
  }
  const keys = await store.blobs.keys();
  for (const key of keys) {
    const bytes = await store.blobs.get(key);
    if (bytes) files[`blobs/${encodeURIComponent(key)}`] = bytes;
  }
  const manifest: BackupManifest = {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    createdAt: opts.now ?? new Date().toISOString(),
    app: { version: opts.appVersion ?? '0.1.0' },
    counts,
    blobs: keys.length,
  };
  files['manifest.json'] = strToU8(JSON.stringify(manifest, null, 2));
  return zipSync(files, { level: 6 });
}

/** Read and check a backup without changing anything. Throws ValidationError in plain words. */
export function readBackup(bytes: Uint8Array): { manifest: BackupManifest; docs: Map<CollectionName, AnyDoc[]>; blobs: [string, Uint8Array][] } {
  let files: Record<string, Uint8Array>;
  try { files = unzipSync(bytes); } catch { throw new ValidationError('This file isn\'t a Classroom Stack backup (it isn\'t a zip file).'); }
  const raw = files['manifest.json'];
  if (!raw) throw new ValidationError('This file isn\'t a Classroom Stack backup (it has no manifest).');
  let manifest: BackupManifest;
  try { manifest = JSON.parse(strFromU8(raw)) as BackupManifest; } catch { throw new ValidationError('This backup\'s manifest is damaged.'); }
  if (!manifest || manifest.format !== BACKUP_FORMAT) throw new ValidationError('This file isn\'t a Classroom Stack backup.');
  if (typeof manifest.version !== 'number' || manifest.version > BACKUP_VERSION) {
    throw new ValidationError(`This backup was made by a newer version of Classroom Stack (format ${String(manifest.version)}). Update first, then restore it.`);
  }

  const docs = new Map<CollectionName, AnyDoc[]>();
  for (const [path, data] of Object.entries(files)) {
    const m = /^data\/([A-Za-z]+)\.json$/.exec(path);
    if (!m || !isCollection(m[1]!)) continue; // unknown collections from newer versions are ignored
    const coll = m[1] as CollectionName;
    let arr: unknown;
    try { arr = JSON.parse(strFromU8(data)); } catch { throw new ValidationError(`This backup's ${coll} data is damaged.`); }
    if (!Array.isArray(arr)) throw new ValidationError(`This backup's ${coll} data is damaged.`);
    docs.set(coll, arr.map((d, i) => {
      try {
        return parseDoc(coll, d);
      } catch (e) {
        if (e instanceof ValidationError) throw new ValidationError(`Item ${i + 1} in this backup's ${coll} is invalid`, e.issues);
        throw e;
      }
    }));
  }
  const blobs = Object.entries(files)
    .filter(([p]) => p.startsWith('blobs/') && p.length > 6)
    .map(([p, d]) => [decodeURIComponent(p.slice(6)), d] as [string, Uint8Array]);
  return { manifest, docs, blobs };
}

/**
 * merge (default): add what's missing; replace a document only when the backup's copy changed later.
 * replace: make this store exactly match the backup.
 * Everything is checked before anything is written; on any problem nothing changes.
 */
export async function importBackup(store: Store, bytes: Uint8Array, opts: { mode?: 'merge' | 'replace' } = {}): Promise<ImportResult> {
  const mode = opts.mode ?? 'merge';
  const { manifest, docs, blobs } = readBackup(bytes);
  const result: ImportResult = { added: 0, updated: 0, skipped: 0, removed: 0, blobs: 0, manifest };

  await store.transaction(async (tx) => {
    if (mode === 'replace') {
      for (const coll of COLLECTION_NAMES) {
        for (const d of await tx.list(coll, { includeTrashed: true })) { await tx.remove(coll, d.id); result.removed++; }
      }
      for (const k of await tx.blobs.keys()) await tx.blobs.delete(k);
    }
    for (const [coll, list] of docs) {
      for (const doc of list) {
        const cur = mode === 'replace' ? undefined : await tx.get(coll, doc.id);
        if (!cur) { await tx.put(coll, doc as never); result.added++; }
        else if (Date.parse(doc.updatedAt) > Date.parse(cur.updatedAt)) { await tx.put(coll, doc as never); result.updated++; } // as sync does: a save count isn't a clock
        else result.skipped++;
      }
    }
    for (const [key, data] of blobs) {
      if (mode === 'merge' && (await tx.blobs.get(key))) continue;
      await tx.blobs.put(key, data);
      result.blobs++;
    }
  });
  return result;
}
