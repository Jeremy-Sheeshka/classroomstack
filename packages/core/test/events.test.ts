import { it, expect } from 'vitest';
import { createMemoryStore, createRepo } from '../src/index.ts';

it('keeps class events in date order and filters by month', async () => {
  const repo = createRepo(createMemoryStore());
  await repo.events.create({ title: 'Field trip', date: '2026-11-05', time: '09:00' });
  await repo.events.create({ title: 'Assembly', date: '2026-10-20' });
  const late = await repo.events.create({ title: 'Pizza day', date: '2026-10-31', time: '12:00' });
  expect((await repo.events.list({ from: '2026-10-01', to: '2026-10-31' })).map((e) => e.title)).toEqual(['Assembly', 'Pizza day']);
  await repo.events.update(late.id, { title: 'Pizza lunch' });
  await repo.events.remove(late.id);
  expect((await repo.events.list()).map((e) => e.title)).toEqual(['Assembly', 'Field trip']);
});
