import type { Store } from '../store.ts';

export interface RepoOptions {
  /** ISO timestamp source (tests pass a fixed clock). */
  now?: () => string;
  /** Id source (tests pass a counter). */
  newId?: () => string;
}

export interface Ctx {
  store: Store;
  now: () => string;
  newId: () => string;
  /** Fresh metadata for a new document. */
  meta: () => { id: string; createdAt: string; updatedAt: string; version: number; trashedAt: null };
}

export function makeCtx(store: Store, opts: RepoOptions = {}): Ctx {
  const now = opts.now ?? (() => new Date().toISOString());
  const newId = opts.newId ?? (() => globalThis.crypto.randomUUID());
  return {
    store,
    now,
    newId,
    meta: () => { const t = now(); return { id: newId(), createdAt: t, updatedAt: t, version: 0, trashedAt: null }; },
  };
}

export const byOrder = <T extends { order: number; createdAt: string }>(a: T, b: T) =>
  a.order - b.order || a.createdAt.localeCompare(b.createdAt);

export const nextOrder = (docs: { order: number }[]) => docs.reduce((m, d) => Math.max(m, d.order), -1) + 1;
