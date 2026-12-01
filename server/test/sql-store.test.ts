// The server's SQLite store passes the same contract as the browser's stores, keeps workspaces
// apart, numbers its changes for sync, and keeps everything after a restart.
import { describe, it, expect } from 'vitest';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runStoreContract } from '@classroomstack/core/contract';
import { openDb, ensureWorkspace, type Db } from '../src/db.ts';
import { createSqlStore } from '../src/store/sql.ts';

const tmp = (name: string) => mkdtempSync(join(tmpdir(), `cs-${name}-`));
function make(workspace = 'w1', db: Db = openDb(':memory:'), filesDir = tmp('files')) {
  ensureWorkspace(db, workspace);
  return createSqlStore({ db, workspace, filesDir });
}
const T0 = '2026-10-15T08:00:00.000Z';
const cls = (id: string, extra: Record<string, unknown> = {}) => ({ id, createdAt: T0, updatedAt: T0, version: 0, trashedAt: null, title: 'Class ' + id, colour: '#2B5CE6', order: 0, notes: '', unitNotes: {}, behaviours: [], periods: [], syncStudents: false, ...extra });

runStoreContract('sqlite', () => make());

describe('the sqlite store on the server', () => {
  it('keeps workspaces apart: documents and files', async () => {
    const db = openDb(':memory:');
    const files = tmp('files');
    const a = make('teacher-a', db, files), b = make('teacher-b', db, files);
    await a.insert('classes', cls('c1'));
    await a.blobs.put('pic', new Uint8Array([1, 2]));
    expect(await b.get('classes', 'c1')).toBeUndefined();
    expect(await b.list('classes')).toEqual([]);
    expect(await b.blobs.get('pic')).toBeUndefined();
    expect(await b.blobs.keys()).toEqual([]);
    await b.insert('classes', cls('c1', { title: 'Not the same class' })); // same id, other workspace
    expect((await a.get('classes', 'c1'))?.title).toBe('Class c1');
  });

  it('numbers every change for sync, and remembers removals', async () => {
    const s = make();
    await s.insert('classes', cls('c1'));
    await s.insert('classes', cls('c2'));
    await s.patch('classes', 'c1', { title: 'Div 9' });
    await s.remove('classes', 'c2');
    const all = s.changesSince(0);
    expect(all.changes.map((c) => [c.id, c.seq, c.doc ? c.doc.version : null])).toEqual([['c1', 3, 2], ['c2', 4, null]]);
    expect(all.seq).toBe(4);
    expect(all.more).toBe(false);
    expect(s.changesSince(4)).toEqual({ changes: [], seq: 4, more: false });
    // in pages
    const first = s.changesSince(0, 1);
    expect(first.changes.map((c) => c.id)).toEqual(['c1']);
    expect(first.more).toBe(true);
    expect(s.changesSince(first.seq, 1).changes.map((c) => c.id)).toEqual(['c2']);
    // a removed document can be made again
    await s.insert('classes', cls('c2'));
    expect((await s.get('classes', 'c2'))?.version).toBe(1);
  });

  it('a transaction gets change numbers when it commits, and none when it fails', async () => {
    const s = make();
    await expect(s.transaction(async (tx) => { await tx.insert('classes', cls('c1')); throw new Error('no'); })).rejects.toThrow('no');
    expect(s.changesSince(0).changes).toEqual([]);
    await s.transaction(async (tx) => { await tx.insert('classes', cls('c1')); await tx.insert('classes', cls('c2')); });
    expect(s.changesSince(0).changes.map((c) => c.seq)).toEqual([1, 2]);
  });

  it('keeps everything after the database is closed and opened again', async () => {
    const dir = tmp('db');
    const files = tmp('files');
    const file = join(dir, 'classroomstack.sqlite');
    const db1 = openDb(file);
    const s1 = make('w1', db1, files);
    await s1.insert('classes', cls('c1'));
    await s1.blobs.put('pic', new Uint8Array([9, 8, 7]));
    const applied = (db1.prepare('SELECT COUNT(*) AS n FROM migrations').get() as { n: number }).n;
    db1.close();
    const db2 = openDb(file); // migrations run again and change nothing
    const s2 = createSqlStore({ db: db2, workspace: 'w1', filesDir: files });
    expect((await s2.get('classes', 'c1'))?.title).toBe('Class c1');
    expect(Array.from((await s2.blobs.get('pic'))!)).toEqual([9, 8, 7]);
    expect((db2.prepare('SELECT COUNT(*) AS n FROM migrations').get() as { n: number }).n).toBe(applied);
    db2.close();
  });

  it('refuses to write into a workspace that does not exist', async () => {
    const s = createSqlStore({ db: openDb(':memory:'), workspace: 'nobody', filesDir: tmp('files') });
    await expect(s.insert('classes', cls('c1'))).rejects.toThrow(/does not exist/);
  });
});
