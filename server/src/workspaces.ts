// One SQL store per workspace, made when first needed and kept (each holds only prepared statements).
import { join } from 'node:path';
import type { Db } from './db.ts';
import { createSqlStore, type SqlStore } from './store/sql.ts';

export type StoreFor = (workspace: string) => SqlStore;

export function workspaceStores(db: Db, dataDir: string): StoreFor {
  const filesDir = join(dataDir, 'files');
  const cache = new Map<string, SqlStore>();
  return (workspace) => {
    let s = cache.get(workspace);
    if (!s) {
      s = createSqlStore({ db, workspace, filesDir });
      cache.set(workspace, s);
      if (cache.size > 500) cache.delete(cache.keys().next().value!);
    }
    return s;
  };
}
