// The Library's linked folders: types from file names, what to skip, stable ids, and an index that
// adds, updates and removes as the folder changes.
import { describe, it, expect } from 'vitest';
import { createMemoryStore, createRepo, mimeFromName, shouldIgnore, linkedFileId, indexFolder, readLinked, kindOf } from '../src/index.ts';

type FakeEntry = { kind: 'file' | 'directory'; name: string; [k: string]: unknown };
const file = (name: string, size = 10, modified = 1000, body = 'x'): FakeEntry => ({
  kind: 'file', name, async getFile() { return { name, size, lastModified: modified, type: '', arrayBuffer: async () => new TextEncoder().encode(body).buffer }; },
});
const dir = (name: string, children: FakeEntry[]): FakeEntry => ({
  kind: 'directory', name,
  async *values() { for (const c of children) yield c; },
  async getDirectoryHandle(n: string) { const d = children.find((c) => c.kind === 'directory' && c.name === n); if (!d) throw new Error('NotFoundError'); return d; },
  async getFileHandle(n: string) { const f = children.find((c) => c.kind === 'file' && c.name === n); if (!f) throw new Error('NotFoundError'); return f; },
});
const NOW = '2026-10-14T12:00:00.000Z';

describe('file types and skips', () => {
  it('knows common classroom file types by name', () => {
    expect(mimeFromName('Unit 3.PDF')).toBe('application/pdf');
    expect(mimeFromName('song.mp3')).toBe('audio/mpeg');
    expect(mimeFromName('photo.JPEG')).toBe('image/jpeg');
    expect(mimeFromName('plan.docx')).toBe('application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    expect(mimeFromName('words.csv')).toBe('text/csv');
    expect(mimeFromName('mystery')).toBe('application/octet-stream');
  });
  it('skips hidden, system and lock files', () => {
    for (const n of ['.DS_Store', 'Thumbs.db', 'desktop.ini', '~$plan.docx', '.git', 'node_modules', '$RECYCLE.BIN']) expect(shouldIgnore(n)).toBe(true);
    expect(shouldIgnore('Unit 3.pdf')).toBe(false);
  });
  it('gives each linked file a stable id from its folder and path', () => {
    expect(linkedFileId('root1', 'Math/Unit 3.pdf')).toBe(linkedFileId('root1', 'Math/Unit 3.pdf'));
    expect(linkedFileId('root1', 'Math/Unit 3.pdf')).not.toBe(linkedFileId('root1', 'Math/Unit 4.pdf'));
    expect(linkedFileId('root1', 'a'.repeat(900)).length).toBeLessThanOrEqual(64);
  });
});

describe('indexing a linked folder', () => {
  const folder = (extra: FakeEntry[] = [], modified = 1000) => dir('Teaching', [
    file('Welcome.pdf', 100, modified),
    file('.DS_Store'),
    dir('Math', [file('Fractions.pdf', 200), file('counting.mp3', 300), dir('.git', [file('HEAD')])]),
    dir('Reading', [file('Sight words.txt', 40), file('~$draft.docx')]),
    ...extra,
  ]);

  it('adds every real file with its folder, type and size', async () => {
    const store = createMemoryStore();
    const repo = createRepo(store);
    const root = await repo.files.linkRoot({ name: 'Teaching' });
    const r = await indexFolder(store, { rootId: root.id, dir: folder() as never, now: NOW });
    expect(r).toMatchObject({ added: 4, updated: 0, removed: 0, total: 4, truncated: false });
    const files = await repo.files.list({ rootId: root.id });
    expect(files.map((f) => [f.folder, f.name, f.size]).sort()).toEqual([
      ['/', 'Welcome.pdf', 100], ['/Math', 'Fractions.pdf', 200], ['/Math', 'counting.mp3', 300], ['/Reading', 'Sight words.txt', 40],
    ].sort());
    expect(files.every((f) => f.source === 'linked' && f.path && !f.blobKey)).toBe(true);
    expect(kindOf(files.find((f) => f.name === 'counting.mp3')!)).toBe('audio');
    expect(await store.get('linkedRoots', root.id)).toMatchObject({ entryCount: 4, lastIndexedAt: NOW });
  });

  it('on the next look, only changed files are updated and missing ones removed', async () => {
    const store = createMemoryStore();
    const repo = createRepo(store);
    const root = await repo.files.linkRoot({ name: 'Teaching' });
    await indexFolder(store, { rootId: root.id, dir: folder() as never, now: NOW });
    const fav = (await repo.files.list({ rootId: root.id })).find((f) => f.name === 'Fractions.pdf')!;
    await repo.files.update(fav.id, { favourite: true });
    const changed = dir('Teaching', [
      file('Welcome.pdf', 120, 2000), // edited
      dir('Math', [file('Fractions.pdf', 200), file('counting.mp3', 300)]),
      file('New poster.png', 50), // new
    ]); // Reading/Sight words.txt is gone
    const r = await indexFolder(store, { rootId: root.id, dir: changed as never, now: NOW });
    expect(r).toMatchObject({ added: 1, updated: 1, removed: 1, total: 4 });
    expect((await repo.files.get(fav.id))!.favourite).toBe(true); // your favourites survive
  });

  it('stops at a limit and says so', async () => {
    const store = createMemoryStore();
    const repo = createRepo(store);
    const root = await repo.files.linkRoot({ name: 'Big' });
    const many = dir('Big', Array.from({ length: 30 }, (_, i) => file(`f${i}.png`)));
    const r = await indexFolder(store, { rootId: root.id, dir: many as never, now: NOW, limit: 10 });
    expect(r).toMatchObject({ total: 10, truncated: true });
  });

  it('reads a linked file by its path', async () => {
    const d = dir('Teaching', [dir('Reading', [file('Sight words.txt', 3, 1000, 'the')])]);
    const bytes = await readLinked(d as never, 'Reading/Sight words.txt');
    expect(new TextDecoder().decode(bytes)).toBe('the');
  });
});

describe('link files and lists', () => {
  it('reads web shortcuts from Windows, Mac, Linux and Google Drive', async () => {
    const { parseLinkFile } = await import('../src/index.ts');
    expect(parseLinkFile('Site.url', '[InternetShortcut]\r\nURL=https://example.org/page\r\n')).toBe('https://example.org/page');
    expect(parseLinkFile('Site.webloc', '<?xml version="1.0"?><plist version="1.0"><dict><key>URL</key><string>https://example.org/mac</string></dict></plist>')).toBe('https://example.org/mac');
    expect(parseLinkFile('Site.desktop', '[Desktop Entry]\nType=Link\nURL=https://example.org/linux\n')).toBe('https://example.org/linux');
    expect(parseLinkFile('Plan.gdoc', '{"url": "https://docs.google.com/open?id=abc123", "doc_id": "abc123"}')).toBe('https://docs.google.com/open?id=abc123');
    expect(parseLinkFile('Deck.gslides', '{"doc_id": "xyz789", "email": "x"}')).toBe('https://docs.google.com/presentation/d/xyz789/edit');
    expect(parseLinkFile('Marks.gsheet', '{"doc_id": "s1"}')).toBe('https://docs.google.com/spreadsheets/d/s1/edit');
  });
  it('never opens anything but web addresses', async () => {
    const { parseLinkFile } = await import('../src/index.ts');
    expect(parseLinkFile('Bad.url', '[InternetShortcut]\nURL=javascript:alert(1)\n')).toBeNull();
    expect(parseLinkFile('Bad.url', '[InternetShortcut]\nURL=file:///C:/secret.txt\n')).toBeNull();
    expect(parseLinkFile('Notes.txt', 'URL=https://example.org')).toBeNull();
    expect(parseLinkFile('Broken.gdoc', 'not json')).toBeNull();
  });
  it('splits lists into rows: CSV with quotes, or text lines with | or tabs', async () => {
    const { parseRows } = await import('../src/index.ts');
    expect(parseRows('7 × 8,56\n"Hello, world","Bonjour, le monde"\n"She said ""hi""",x\n', 'facts.csv')).toEqual([['7 × 8', '56'], ['Hello, world', 'Bonjour, le monde'], ['She said "hi"', 'x']]);
    expect(parseRows('cat | gato\r\ndog\tperro\n\nbird\n', 'words.txt')).toEqual([['cat', 'gato'], ['dog', 'perro'], ['bird']]);
  });
});
