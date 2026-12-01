// The storage interface every driver implements (memory, browser/Dexie, server/SQLite, HTTP).
// Drivers are deliberately dumb: validate, version, persist, notify. Domain rules live in repo/.
import type { CollectionName, DocByCollection } from './schemas.ts';

export interface Query {
  /** Equality filters on top-level fields; `null` matches null. */
  where?: Record<string, unknown>;
  /** Include documents whose `trashedAt` is set. Default false. */
  includeTrashed?: boolean;
}

export type AnyDoc = DocByCollection[CollectionName];

export interface ChangeEvent {
  coll: CollectionName;
  id: string;
  kind: 'put' | 'remove';
  doc?: AnyDoc;
}

export interface PatchOptions {
  /** Reject with ConflictError unless the stored version equals this. */
  expectedVersion?: number;
  /** Timestamp to record as updatedAt (defaults to now). */
  now?: string;
}

export interface BlobStore {
  put(key: string, data: Uint8Array): Promise<void>;
  get(key: string): Promise<Uint8Array | undefined>;
  delete(key: string): Promise<void>;
  keys(): Promise<string[]>;
}

export interface Store {
  readonly kind: string;
  get<C extends CollectionName>(coll: C, id: string): Promise<DocByCollection[C] | undefined>;
  list<C extends CollectionName>(coll: C, query?: Query): Promise<DocByCollection[C][]>;
  /** Create a new document at version 1. ConflictError if the id exists. */
  insert<C extends CollectionName>(coll: C, doc: DocByCollection[C]): Promise<DocByCollection[C]>;
  /** Store a document exactly as given (undo, import, sync). */
  put<C extends CollectionName>(coll: C, doc: DocByCollection[C]): Promise<DocByCollection[C]>;
  /** Shallow-merge fields, validate, bump the version. NotFoundError / ConflictError / ValidationError. */
  patch<C extends CollectionName>(coll: C, id: string, patch: Partial<DocByCollection[C]>, opts?: PatchOptions): Promise<DocByCollection[C]>;
  remove(coll: CollectionName, id: string): Promise<void>;
  /**
   * Run fn as one unit of work. Use the `tx` store it receives for every read and write inside:
   * its writes are buffered (and visible to its own reads), then committed together when fn
   * returns. If fn throws, nothing is written. Other callers never see half-done work.
   */
  transaction<T>(fn: (tx: Store) => Promise<T>): Promise<T>;
  subscribe(listener: (e: ChangeEvent) => void): () => void;
  readonly blobs: BlobStore;
}

export function matchesQuery(doc: Record<string, unknown>, query?: Query): boolean {
  if (!query?.includeTrashed && doc['trashedAt']) return false;
  if (query?.where) {
    for (const [k, v] of Object.entries(query.where)) {
      if ((doc[k] ?? null) !== v) return false;
    }
  }
  return true;
}
