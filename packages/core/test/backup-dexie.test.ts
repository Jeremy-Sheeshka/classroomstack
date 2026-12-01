import 'fake-indexeddb/auto';
import { it, expect } from 'vitest';
import { createRepo } from '../src/index.ts';
import { exportBackup, importBackup } from '../src/backup.ts';
import { createDexieStore } from '../src/drivers/dexie.ts';

let n = 0;
const fresh = () => createDexieStore({ name: `backup-${Date.now()}-${++n}` });

it('backs up and restores a browser (IndexedDB) store, files included', async () => {
  const a = fresh();
  const repo = createRepo(a);
  const { stack, screen } = await repo.stacks.create({ title: 'Science' });
  await repo.widgets.add({ stackId: stack.id, screenId: screen.id, type: 'timer', w: 200, h: 140, data: { minutes: 4 } });
  await a.blobs.put('pic', new Uint8Array([1, 2, 3]));
  const zip = await exportBackup(a);

  const b = fresh();
  const r = await importBackup(b, zip);
  expect(r.added).toBe(3);
  expect(r.blobs).toBe(1);
  expect((await createRepo(b).widgets.list(stack.id))[0]!.data).toEqual({ minutes: 4 });

  // restoring over existing work in replace mode clears what isn't in the backup
  await createRepo(b).stacks.create({ title: 'Extra' });
  await importBackup(b, zip, { mode: 'replace' });
  expect((await createRepo(b).stacks.list()).map((s) => s.title)).toEqual(['Science']);
  a.close(); b.close();
});
