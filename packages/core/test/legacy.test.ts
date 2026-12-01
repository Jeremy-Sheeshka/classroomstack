import { describe, it, expect } from 'vitest';
import { zipSync, unzipSync, strToU8, strFromU8 } from 'fflate';
import { createMemoryStore, createRepo, ValidationError } from '../src/index.ts';
import { importLegacyZip, importLegacyFiles } from '../src/legacy/import.ts';

const T = '2026-08-21T10:00:00.000Z';
const byId = (arr: Record<string, unknown>[]) => Object.fromEntries(arr.map((x) => [x['id'], x]));

function legacyZip() {
  const folders = byId([{ id: 'f1', title: 'Div 3', color: '#00C875', order: 0, created: T, updated: T, trashed: null, unitNotes: { Plants: 'Bring seeds' } }]);
  const decks = byId([
    { id: 'd1', title: 'Monday morning', folderId: 'f1', created: T, updated: T, opened: T, trashed: null, unit: 'Plants' },
    { id: 'd2', title: 'Classroom rules', folderId: 'f1', created: T, updated: T, trashed: null, legacyUserId: 'abc', migrated: T },
    { id: 'd3', title: 'Old one', folderId: null, created: T, updated: T, trashed: T },
  ]);
  const stacks = byId([
    { id: 's1', title: 'Welcome', stackDeckId: 'd1', order: 0, created: T, updated: T, trashed: null },
    { id: 's2', title: 'Rules', stackDeckId: 'd2', order: 0, created: T, updated: T, trashed: null },
  ]);
  const widgets = byId([
    { id: 'w1', type: 'WIDGET_TEXT_V1', stackId: 's1', stackDeckId: 'd1', x: 10, y: 20, width: 300, height: 120, z: 3, rotation: 0, isLocked: false, trashed: null, text: JSON.stringify({ ops: [{ insert: 'Good morning ' }, { attributes: { bold: true }, insert: 'class' }, { insert: '\n' }] }) },
    { id: 'w2', type: 'WIDGET_TIMER_V1', stackId: 's1', stackDeckId: 'd1', x: 400, y: 20, width: 200, height: 140, z: 4, trashed: null, intervals: [{ title: 'Bell work', milliseconds: 420000 }] },
    { id: 'w3', type: 'WIDGET_STICKER_V1', stackId: 's1', stackDeckId: 'd1', x: 0, y: 0, width: 100, height: 100, z: 1, trashed: null, stickerId: 'captured-1' },
    { id: 'w4', type: 'WIDGET_ACTIVITY_V1', stackId: 's1', stackDeckId: 'd1', x: 0, y: 0, width: 640, height: 480, z: 1, trashed: null, slug: 'abacus' },
    { id: 'w5', type: 'WIDGET_IMAGE_V1', stackId: 's1', stackDeckId: 'd1', x: 0, y: 300, width: 240, height: 160, z: 2, trashed: null, materialId: 'm1', fit: 'contain' },
    { id: 'w6', type: 'WIDGET_IMAGE_V1', stackId: 's2', stackDeckId: 'd2', x: 0, y: 0, width: 240, height: 160, z: 2, trashed: null, materialId: 'm2' },
    { id: 'w7', type: 'WIDGET_CLOCK_V1', stackId: null, stackDeckId: 'd1', x: 1200, y: 20, width: 180, height: 120, z: 5, trashed: null },
    { id: 'w8', type: 'WIDGET_SCOREBOARD_V1', stackId: 's1', stackDeckId: 'd1', x: 700, y: 400, width: 240, height: 160, z: 6, trashed: null, homeTeam: 'Orcas', awayTeam: 'Ravens', homeAwayScoreHome: 3, homeAwayScoreAway: 5 },
    { id: 'w9', type: 'WIDGET_ANNOTATION_V1', stackId: 's1', stackDeckId: 'd1', x: 0, y: 0, width: 200, height: 200, z: 7, trashed: null, shape: 'M0 0 L10 10' },
    { id: 'w10', type: 'WIDGET_TEXT_V1', stackId: 's2', stackDeckId: 'd2', x: 0, y: 200, width: 300, height: 120, z: 3, trashed: null, text: 'Be kind' },
  ]);
  const materials = byId([
    { id: 'm1', type: 'MATERIAL_IMAGE_V1', dataType: 'MATERIAL_IMAGE_V1', uploadPath: 'uploads/photo.png', mimeType: 'image/png', originalUrl: 'http://127.0.0.1:8899/uploads/photo.png', trashed: null, created: T, updated: T },
    { id: 'm2', type: 'MATERIAL_IMAGE_V1', dataType: 'MATERIAL_IMAGE_V1', uploadPath: 'uploads/teams/t1/materials/clip.png', mimeType: 'image/png', trashed: null, created: T, updated: T },
    { id: 'm3', type: 'MATERIAL_STUDENT_LIST_V1', title: 'Div 3', trashed: null, created: T, updated: T, students: [{ id: 'p1', name: 'Test Student A' }, { id: 'p2', name: 'Test Student B' }] },
  ]);
  return zipSync({
    'data/folders.json': strToU8(JSON.stringify(folders)),
    'data/decks.json': strToU8(JSON.stringify(decks)),
    'data/stacks.json': strToU8(JSON.stringify(stacks)),
    'data/widgets.json': strToU8(JSON.stringify(widgets)),
    'data/materials.json': strToU8(JSON.stringify(materials)),
    'data/calendar-events.json': strToU8(JSON.stringify([{ id: 'e1', date: '2026-10-31', title: 'Pizza day' }])),
    'data/uploads/photo.png': new Uint8Array([137, 80, 78, 71]),
    'data/uploads/teams/t1/materials/clip.png': new Uint8Array([1, 2, 3]),
    'templates/captured.json': strToU8('{}'),
    'README.txt': strToU8('old backup'),
  });
}

describe('importing the old app', () => {
  it('brings across classes, stacks, screens, widgets, class lists and events', async () => {
    const store = createMemoryStore();
    const repo = createRepo(store);
    const report = await importLegacyZip(store, legacyZip(), { now: '2026-10-14T08:00:00.000Z' });
    expect((await repo.classes.list()).map((c) => c.title)).toEqual(['Div 3']);
    expect((await repo.classes.list())[0]!.unitNotes).toEqual({ Plants: 'Bring seeds' });
    const stacks = await repo.stacks.list();
    expect(stacks.map((s) => s.title).sort()).toEqual(['Classroom rules', 'Monday morning']);
    expect(stacks.find((s) => s.title === 'Monday morning')).toMatchObject({ classId: 'f1', unit: 'Plants' });
    const widgets = await repo.widgets.list('d1');
    const text = widgets.find((w) => w.type === 'text')!;
    expect(text.data['text']).toBe('Good morning class');
    expect(widgets.find((w) => w.type === 'timer')!.data).toMatchObject({ durationMs: 420000, label: 'Bell work' });
    expect(widgets.find((w) => w.type === 'clock')!.screenId).toBeNull();
    expect(widgets.find((w) => w.type === 'scoreboard')!.data['teams']).toEqual([{ name: 'Orcas', score: 3 }, { name: 'Ravens', score: 5 }]);
    const list = (await repo.classLists.list())[0]!;
    expect(list).toMatchObject({ title: 'Div 3', classId: 'f1' });
    expect(list.students.map((s) => s.name)).toEqual(['Test Student A', 'Test Student B']);
    expect((await repo.events.list()).map((e) => e.title)).toEqual(['Pizza day']);
    expect(report.imported).toMatchObject({ classes: 1, stacks: 2, screens: 2, classLists: 1, events: 1 });
  });

  it('keeps your own uploaded pictures and skips captured stickers, template images, activities and annotations', async () => {
    const store = createMemoryStore();
    const repo = createRepo(store);
    const report = await importLegacyZip(store, legacyZip(), { now: '2026-10-14T08:00:00.000Z' });
    const img = (await repo.widgets.list('d1')).find((w) => w.type === 'image')!;
    const file = await store.get('files', img.data['fileId'] as string);
    expect(file).toMatchObject({ name: 'photo.png', mime: 'image/png', source: 'stored' });
    expect(Array.from((await store.blobs.get(file!.blobKey!))!)).toEqual([137, 80, 78, 71]);
    expect((await repo.widgets.list('d2')).filter((w) => w.type === 'image')).toEqual([]);
    expect(report.skipped).toMatchObject({ 'captured stickers': 1, 'activities (not in Classroom Stack yet)': 1, 'template pictures': 1, annotations: 1 });
    expect(report.trashedSkipped).toBe(1);
    expect(report.fromTemplates).toEqual(['Classroom rules']);
    expect(JSON.stringify(await store.list('widgets', { includeTrashed: true }))).not.toContain('captured-1');
  });

  it('leaves out a stack that started as another website\'s template when nothing of yours is left on it', async () => {
    const store = createMemoryStore();
    const repo = createRepo(store);
    const files = unzipSync(legacyZip());
    const widgets = JSON.parse(strFromU8(files['data/widgets.json']!));
    delete widgets.w10; // now only the other website's picture is on "Classroom rules"
    files['data/widgets.json'] = strToU8(JSON.stringify(widgets));
    const report = await importLegacyZip(store, zipSync(files), { now: '2026-10-14T08:00:00.000Z' });
    expect((await repo.stacks.list()).map((s) => s.title)).toEqual(['Monday morning']);
    expect(report.skipped).toMatchObject({ 'stacks with nothing of yours left on them': 1 });
    expect(report.fromTemplates).toEqual([]);
    expect(await store.get('screens', 's2')).toBeUndefined();
  });

  it('importing the same backup twice does not duplicate anything', async () => {
    const store = createMemoryStore();
    await importLegacyZip(store, legacyZip(), { now: '2026-10-14T08:00:00.000Z' });
    const before = (await store.list('widgets')).length;
    await importLegacyZip(store, legacyZip(), { now: '2026-10-14T08:00:00.000Z' });
    expect((await store.list('widgets')).length).toBe(before);
  });

  it('refuses a file that is not an old Classroom Stack backup', async () => {
    const store = createMemoryStore();
    await expect(importLegacyZip(store, zipSync({ 'hello.txt': strToU8('hi') }))).rejects.toBeInstanceOf(ValidationError);
    await expect(importLegacyZip(store, new Uint8Array([1, 2]))).rejects.toBeInstanceOf(ValidationError);
  });
});

describe('importing the old data folder (everything the export left out)', () => {
  const svg = strToU8('<svg xmlns="http://www.w3.org/2000/svg"><rect width="10" height="10" fill="#FFD9C9"/></svg>');
  function dataFolder(prefix = 'data-local/') {
    const decks = byId([{ id: 'd1', title: 'Monday morning', folderId: null, created: T, updated: T, trashed: null }]);
    const stacks = byId([
      { id: 's1', title: 'Welcome', stackDeckId: 'd1', order: 0, created: T, updated: T, trashed: null },
      { id: 's2', title: 'Reading', stackDeckId: 'd1', order: 1, created: T, updated: T, trashed: null, backgroundId: 'bg-from-elsewhere' },
    ]);
    const widgets = byId([
      { id: 'w1', type: 'WIDGET_BACKGROUND_V1', stackId: 's1', stackDeckId: 'd1', x: 0, y: 0, width: 200, height: 120, trashed: null, background: '#DEEBE2' },
      { id: 'w2', type: 'WIDGET_PDF_VIEWER_V1', stackId: 's1', stackDeckId: 'd1', x: 0, y: 200, width: 400, height: 300, trashed: null, text: 'PDF Viewer' },
      { id: 'w3', type: 'WIDGET_MUSIC_PLAYER_V1', stackId: 's1', stackDeckId: 'd1', x: 500, y: 200, width: 300, height: 160, trashed: null, text: 'Music Player' },
      { id: 'w4', type: 'WIDGET_IMAGE_GALLERY_V1', stackId: 's2', stackDeckId: 'd1', x: 0, y: 0, width: 400, height: 300, trashed: null, text: 'Image Gallery' },
      { id: 'w5', type: 'WIDGET_IMAGE_LIBRARY_V1', stackId: 's2', stackDeckId: 'd1', x: 0, y: 0, width: 400, height: 300, trashed: null },
    ]);
    const saved = [
      { id: 'lib1', type: 'WIDGET_TEXT_V1', title: 'Morning message', width: 400, height: 200, text: JSON.stringify({ ops: [{ insert: 'Hang up your coat\n' }] }) },
      { id: 'lib2', type: 'WIDGET_TIMER_V1', width: 240, height: 160, intervals: [{ title: 'Tidy up', milliseconds: 120000 }] },
      { id: 'lib3', type: 'WIDGET_ANNOTATION_V1', width: 100, height: 100, shape: 'M0 0' },
      { id: 'lib4', type: 'WIDGET_STICKER_V1', width: 100, height: 100, stickerId: 'captured-2' },
    ];
    return {
      [prefix + 'decks.json']: strToU8(JSON.stringify(decks)),
      [prefix + 'stacks.json']: strToU8(JSON.stringify(stacks)),
      [prefix + 'widgets.json']: strToU8(JSON.stringify(widgets)),
      [prefix + 'widget-library.json']: strToU8(JSON.stringify(saved)),
      [prefix + 'carousels.json']: strToU8(JSON.stringify({ c1: { images: ['/somewhere/else/photo.jpg'], intervalSeconds: 10, mode: 'cover' } })),
      [prefix + 'wallpapers/sunset-glow.svg']: svg,
      [prefix + 'wallpapers/mint-sky.svg']: svg,
      [prefix + 'galleries/field-trip/one.jpg']: new Uint8Array([255, 216, 255, 1]),
      [prefix + 'galleries/field-trip/two.jpg']: new Uint8Array([255, 216, 255, 2]),
      [prefix + 'media/chime.wav']: new Uint8Array([82, 73, 70, 70]),
      [prefix + 'pdf/worksheet.pdf']: new Uint8Array([37, 80, 68, 70]),
      [prefix + 'stickers/star.png']: new Uint8Array([137, 80, 78, 71]),
      [prefix + 'uploads/teams/t1/clip.png']: new Uint8Array([1]),
      [prefix + 'pdf-cache/worksheet-1.png']: new Uint8Array([2]),
      [prefix + 'sessions.json']: strToU8('{}'),
    };
  }

  it('brings your files into the Library, where the tools look for them', async () => {
    const store = createMemoryStore();
    const report = await importLegacyZip(store, zipSync(dataFolder()), { now: '2026-10-16T08:00:00.000Z' });
    const files = await store.list('files');
    const where = Object.fromEntries(files.map((f) => [f.name, f.folder]));
    expect(where).toEqual({
      'sunset-glow.svg': '/Backgrounds', 'mint-sky.svg': '/Backgrounds', 'one.jpg': '/Pictures/field-trip', 'two.jpg': '/Pictures/field-trip',
      'chime.wav': '/Music', 'worksheet.pdf': '/PDFs', 'star.png': '/Stickers',
    });
    expect(files.find((f) => f.name === 'sunset-glow.svg')).toMatchObject({ mime: 'image/svg+xml', source: 'stored' });
    expect(Array.from((await store.blobs.get(files.find((f) => f.name === 'chime.wav')!.blobKey!))!)).toEqual([82, 73, 70, 70]);
    expect(report.imported['files']).toBe(7);
  });

  it('brings PDF, music and gallery widgets, saved widgets and background colours; leaves out what came from elsewhere', async () => {
    const store = createMemoryStore();
    const repo = createRepo(store);
    const report = await importLegacyZip(store, zipSync(dataFolder()), { now: '2026-10-16T08:00:00.000Z' });
    const widgets = await repo.widgets.list('d1');
    expect(widgets.map((w) => w.type).sort()).toEqual(['background', 'gallery', 'music', 'pdf']);
    expect(widgets.find((w) => w.type === 'gallery')!.data).toEqual({ folder: '/Pictures/field-trip' });
    expect(widgets.find((w) => w.type === 'background')!.data).toEqual({ colour: '#DEEBE2' });
    expect((await store.get('screens', 's1'))!.background).toEqual({ kind: 'colour', value: '#DEEBE2' });
    const saved = await store.list('savedWidgets');
    expect(saved.map((w) => [w.name, w.type]).sort()).toEqual([['Morning message', 'text'], ['Timer 1', 'timer']]);
    expect(saved.find((w) => w.type === 'timer')!.data).toMatchObject({ durationMs: 120000, label: 'Tidy up' });
    expect(report.skipped).toMatchObject({
      'library tools (the Library replaces them)': 1, annotations: 1, 'captured stickers': 1,
      'screen backgrounds from another website': 1, 'background slideshows from another website': 1,
    });
    expect(report.imported).toMatchObject({ savedWidgets: 2, widgets: 4, screens: 2, stacks: 1 });
  });

  it('works from the folder itself (chosen in the browser), and twice brings nothing new', async () => {
    const store = createMemoryStore();
    await importLegacyFiles(store, dataFolder('data-local/'), { now: '2026-10-16T08:00:00.000Z' });
    const again = await importLegacyFiles(store, dataFolder('data-local/'), { now: '2026-10-16T08:00:00.000Z' });
    expect(again.imported).toEqual({});
    expect(again.alreadyHere).toBeGreaterThan(10);
    expect((await store.list('files')).length).toBe(7);
  });
});
