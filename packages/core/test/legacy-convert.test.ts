// Every old widget type converts to sensible new data, and odd or damaged old data is handled.
import { describe, it, expect } from 'vitest';
import { zipSync, strToU8 } from 'fflate';
import { createMemoryStore, createRepo, ValidationError, CLASS_COLOURS } from '../src/index.ts';
import { importLegacyZip } from '../src/legacy/import.ts';

const T = '2026-08-21T10:00:00.000Z';
const NOW = '2026-10-14T08:00:00.000Z';
type Rec = Record<string, unknown>;

function zip(parts: { folders?: Rec[]; decks?: Rec[]; stacks?: Rec[]; widgets?: Rec[]; materials?: Rec[]; events?: unknown; raw?: Record<string, Uint8Array> }) {
  const enc = (v: unknown) => strToU8(JSON.stringify(v));
  const files: Record<string, Uint8Array> = {
    'data/decks.json': enc(parts.decks ?? [{ id: 'd1', title: 'Deck', created: T, updated: T }]),
    'data/stacks.json': enc(parts.stacks ?? [{ id: 's1', title: 'One', stackDeckId: 'd1', order: 0 }]),
    'data/widgets.json': enc(parts.widgets ?? []),
  };
  if (parts.folders) files['data/folders.json'] = enc(parts.folders);
  if (parts.materials) files['data/materials.json'] = enc(parts.materials);
  if (parts.events !== undefined) files['data/calendar-events.json'] = enc(parts.events);
  return zipSync({ ...files, ...(parts.raw ?? {}) });
}
const widget = (type: string, extra: Rec = {}): Rec => ({ id: 'w-' + type, type, stackId: 's1', stackDeckId: 'd1', x: 10, y: 10, width: 300, height: 200, z: 1, ...extra });

async function importOne(type: string, extra: Rec = {}) {
  const store = createMemoryStore();
  await importLegacyZip(store, zip({ widgets: [widget(type, extra)] }), { now: NOW });
  return (await createRepo(store).widgets.list('d1'))[0]!;
}

describe('old widget data converts to the new widgets', () => {
  it.each([
    ['WIDGET_TEXT_V1', { text: 'just plain words' }, 'text', { text: 'just plain words', align: 'center' }],
    ['WIDGET_DOCUMENT_V1', { text: JSON.stringify({ ops: [{ insert: 'Notes\n\n' }] }) }, 'document', { text: 'Notes' }],
    ['WIDGET_TIMER_V1', { intervals: [{ title: 'Timer' }] }, 'timer', { durationMs: 300000, label: '' }],
    ['WIDGET_VISUAL_TIMER_V1', { intervals: [{ title: 'Tidy', minutes: 3 }] }, 'visual-timer', { durationMs: 180000, label: 'Tidy' }],
    ['WIDGET_POLL_V1', { question: 'Snack?', options: ['Apples', 7] }, 'poll', { question: 'Snack?', options: ['Apples', '7'], votes: {}, showResults: true }],
    ['WIDGET_POLL_V1', {}, 'poll', { question: '', options: ['', ''], votes: {}, showResults: true }],
    ['WIDGET_RANDOM_NAME_V1', { names: ['Test A', 'Test B'] }, 'name-picker', { names: ['Test A', 'Test B'] }],
    ['WIDGET_GROUP_MAKER_V1', { names: ['Test C'] }, 'group-maker', { names: ['Test C'] }],
    ['WIDGET_TRAFFIC_LIGHT_V1', { lightColor: 'green', descriptionRed: 'Stop', descriptionYellow: 'Wait', descriptionGreen: 'Go' }, 'traffic-light', { light: 'green', labelRed: 'Stop', labelYellow: 'Wait', labelGreen: 'Go' }],
    ['WIDGET_TRAFFIC_LIGHT_V1', { lightColor: 'purple' }, 'traffic-light', { light: 'off' }],
    ['WIDGET_SCOREBOARD_V1', {}, 'scoreboard', { teams: [{ name: 'Team 1', score: 0 }, { name: 'Team 2', score: 0 }] }],
    ['WIDGET_CLASS_JOBS_V1', { jobs: ['Lights'], students: ['Test D'], rotation: 2 }, 'classroom-jobs', { jobs: ['Lights'], names: ['Test D'], rotation: 2 }],
    ['WIDGET_CLASS_JOBS_V1', {}, 'classroom-jobs', { rotation: 0 }],
    ['WIDGET_JOURNAL_V1', { topics: [{ prompt: 'Best part of today?' }, { prompt: '' }], index: 1 }, 'journal', { prompts: ['Best part of today?'], index: 1 }],
    ['WIDGET_CLASS_LIST_V1', { students: ['Test E'] }, 'class-list', { title: 'Who has finished?', names: ['Test E'] }],
    ['WIDGET_VIDEO_V1', { url: 'https://example.org/v' }, 'video', { url: 'https://example.org/v' }],
    ['WIDGET_EMBED_V1', {}, 'embed', {}],
    ['WIDGET_HYPERLINK_V1', { url: 'https://example.org', title: 'Example' }, 'link', { url: 'https://example.org', title: 'Example' }],
    ['WIDGET_PIXEL_ART_V1', { grid: [[1, 0]], size: 2, palette: ['#000000'] }, 'pixel-art', { grid: [[1, 0]], size: 2, palette: ['#000000'] }],
    ['WIDGET_CLOCK_V1', { anything: 1 }, 'clock', {}],
  ])('%s → %s', async (oldType, extra, newType, data) => {
    const w = await importOne(oldType, extra as Rec);
    expect(w.type).toBe(newType);
    expect(w.data).toEqual(data);
  });

  it('keeps sizes and turns within sensible limits, and keeps the lock', async () => {
    const w = await importOne('WIDGET_DICE_V1', { width: 5, height: 'big', rotation: 900, isLocked: true, x: 10.6 });
    expect(w).toMatchObject({ w: 40, h: 160, rotation: 360, locked: true, x: 11 });
  });

  it('reports widget types it does not know and the old library widgets; PDF and music widgets come across, ready for a file', async () => {
    const store = createMemoryStore();
    const report = await importLegacyZip(store, zip({ widgets: [widget('WIDGET_MYSTERY_V9'), { ...widget('WIDGET_PDF_VIEWER_V1'), id: 'p' }, { ...widget('WIDGET_MUSIC_PLAYER_V1'), id: 'm' }, { ...widget('WIDGET_IMAGE_LIBRARY_V1'), id: 'l' }] }), { now: NOW });
    expect(report.skipped).toEqual({ 'unknown tools': 1, 'library tools (the Library replaces them)': 1 });
    expect((await store.list('widgets')).map((w) => [w.type, w.data]).sort()).toEqual([['music', {}], ['pdf', {}]]);
  });
});

describe('odd old data', () => {
  it('fills in missing titles, colours and dates', async () => {
    const store = createMemoryStore();
    const repo = createRepo(store);
    await importLegacyZip(store, zip({
      folders: [{ id: 'f1', title: '   ', color: 'teal' }],
      decks: [{ id: 'd1', title: '', folderId: 'f1', created: Date.parse(T) }, { id: 'd2', title: 'Elsewhere', folderId: 'gone' }],
      stacks: [{ id: 's1', title: '', stackDeckId: 'd1' }, { id: 's2', title: 'Orphan', stackDeckId: 'missing' }],
    }), { now: NOW });
    const [cls] = await repo.classes.list();
    expect(cls).toMatchObject({ title: 'Class', colour: CLASS_COLOURS[0], createdAt: NOW });
    const stacks = await repo.stacks.list();
    expect(stacks.find((s) => s.id === 'd1')).toMatchObject({ title: 'Untitled stack', classId: 'f1', createdAt: T, lastOpenedAt: null });
    expect(stacks.find((s) => s.id === 'd2')!.classId).toBeNull();
    expect((await repo.screens.list('d1')).map((s) => s.title)).toEqual(['Screen 1']);
    expect(await store.get('screens', 's2')).toBeUndefined();
  });

  it('class lists without a matching class stay unassigned, and blank names are dropped', async () => {
    const store = createMemoryStore();
    await importLegacyZip(store, zip({ materials: [{ id: 'l1', dataType: 'MATERIAL_STUDENT_LIST_V1', title: 'Reading group', students: { a: { name: 'Test F' }, b: { name: '  ' } } }] }), { now: NOW });
    const [list] = await store.list('classLists');
    expect(list).toMatchObject({ title: 'Reading group', classId: null });
    expect(list!.students.map((s) => s.name)).toEqual(['Test F']);
    expect(list!.students[0]!.id).toBeTruthy();
  });

  it('skips events without a proper date or title, and pictures whose file is missing', async () => {
    const store = createMemoryStore();
    const report = await importLegacyZip(store, zip({
      events: [{ id: 'e1', date: 'Oct 31', title: 'Pizza' }, { id: 'e2', date: '2026-10-31', title: ' ' }, { date: '2026-11-11', title: 'Remembrance Day', description: 'Assembly' }],
      materials: [{ id: 'm1', dataType: 'MATERIAL_IMAGE_V1', uploadPath: 'uploads/lost.png' }],
      widgets: [widget('WIDGET_IMAGE_V1', { materialId: 'm1' }), { ...widget('WIDGET_IMAGE_V1'), id: 'w2', materialId: 'nope' }],
    }), { now: NOW });
    const events = await store.list('events');
    expect(events.map((e) => [e.title, e.date, e.notes])).toEqual([['Remembrance Day', '2026-11-11', 'Assembly']]);
    // the owner's own upload whose file is gone says so; a picture with no record is another website's
    expect(report.skipped).toEqual({ 'your pictures whose files weren\'t in the backup (add them again)': 1, 'template pictures': 1 });
  });

  it('says plainly when a part of the old backup is damaged', async () => {
    const store = createMemoryStore();
    const bad = zipSync({ 'data/decks.json': strToU8('[]'), 'data/widgets.json': strToU8('{ not json') });
    await expect(importLegacyZip(store, bad)).rejects.toThrow(ValidationError);
    await expect(importLegacyZip(store, bad)).rejects.toThrow(/widgets file is damaged/);
  });
});
