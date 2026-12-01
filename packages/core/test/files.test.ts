import { it, expect } from 'vitest';
import { createMemoryStore, createRepo } from '../src/index.ts';

it('stores a file with its bytes, lists by folder and kind, and trashes it', async () => {
  const repo = createRepo(createMemoryStore());
  const pic = await repo.files.add({ name: 'frog.png', mime: 'image/png', bytes: new Uint8Array([1, 2, 3]), folder: '/Science' });
  await repo.files.add({ name: 'notes.pdf', mime: 'application/pdf', bytes: new Uint8Array([4]), folder: '/Science' });
  await repo.files.add({ name: 'song.mp3', mime: 'audio/mpeg', bytes: new Uint8Array([5]) });
  expect(pic).toMatchObject({ source: 'stored', size: 3, folder: '/Science' });
  expect(Array.from((await repo.files.bytes(pic.id))!)).toEqual([1, 2, 3]);
  expect((await repo.files.list({ folder: '/Science' })).map((f) => f.name)).toEqual(['frog.png', 'notes.pdf']);
  expect((await repo.files.list({ kind: 'image' })).map((f) => f.name)).toEqual(['frog.png']);
  expect((await repo.files.list({ kind: 'audio' })).map((f) => f.name)).toEqual(['song.mp3']);
  await repo.files.update(pic.id, { favourite: true, tags: ['animals'] });
  expect((await repo.files.list({ favourites: true })).map((f) => f.name)).toEqual(['frog.png']);
  await repo.files.trash(pic.id);
  expect((await repo.files.list({ folder: '/Science' })).map((f) => f.name)).toEqual(['notes.pdf']);
});

it('adds a web link as a file entry', async () => {
  const repo = createRepo(createMemoryStore());
  const link = await repo.files.addLink({ name: 'Math game', url: 'https://example.org/game' });
  expect(link).toMatchObject({ source: 'link', url: 'https://example.org/game', mime: 'text/uri-list' });
});
