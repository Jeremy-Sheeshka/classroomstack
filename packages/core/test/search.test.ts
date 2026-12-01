// Quick find: ranking, accents, every word must match, and an index built from the store.
import { describe, it, expect } from 'vitest';
import { createMemoryStore, createRepo, normalizeText, searchItems, textOfData, buildSearchIndex } from '../src/index.ts';

const item = (title: string, extra: Record<string, unknown> = {}) => ({ id: title, kind: 'test', title, ...extra });
const titles = (hits: { item: { title: string } }[]) => hits.map((h) => h.item.title);

describe('searchItems', () => {
  it('ignores case, accents and extra spaces', () => {
    expect(normalizeText('  Écriture   FRANÇAISE ')).toBe('ecriture francaise');
    expect(titles(searchItems([item('Écriture')], 'ecri'))).toEqual(['Écriture']);
  });

  it('an exact title beats a word start, which beats a match inside a word', () => {
    const items = [item('Overtime'), item('Timer and bell'), item('Timer')];
    expect(titles(searchItems(items, 'time'))).toEqual(['Timer', 'Timer and bell', 'Overtime']);
    expect(titles(searchItems(items, 'timer'))).toEqual(['Timer', 'Timer and bell']);
  });

  it('every word has to match somewhere', () => {
    const items = [item('Morning meeting', { keywords: 'Div 9' }), item('Morning meeting copy', { keywords: 'Room 12' })];
    expect(titles(searchItems(items, 'morning div'))).toEqual(['Morning meeting']);
    expect(searchItems(items, 'morning gym')).toEqual([]);
  });

  it('title matches rank above matches in the text', () => {
    const items = [item('Math', { text: 'fractions practice' }), item('Fractions')];
    expect(titles(searchItems(items, 'fractions'))).toEqual(['Fractions', 'Math']);
  });

  it('finds letters typed in order (tmr → Timer), below real matches, but not from two letters', () => {
    const items = [item('Timer'), item('Dice'), item('tmrw plans')];
    expect(titles(searchItems(items, 'tmr'))).toEqual(['tmrw plans', 'Timer']);
    expect(searchItems([item('Timer')], 'tr')).toEqual([]);
  });

  it('a boost breaks ties, and the limit is respected', () => {
    const items = [item('Clock A'), item('Clock B', { boost: 2 }), item('Clock C')];
    expect(titles(searchItems(items, 'clock'))[0]).toBe('Clock B');
    expect(searchItems(items, 'clock', { limit: 2 })).toHaveLength(2);
  });

  it('an empty query finds nothing', () => {
    expect(searchItems([item('Timer')], '   ')).toEqual([]);
  });
});

describe('textOfData', () => {
  it('collects words from widget data, without links, ids, colours or markup', () => {
    const text = textOfData({ text: '<p>Hello <b>class</b></p>', url: 'https://example.org', fileId: 'abc123', prompts: ['How are you?'], colour: '#ffffff', nested: { label: 'Clean-up' }, n: 5, on: true });
    expect(text).toContain('Hello class');
    expect(text).toContain('How are you?');
    expect(text).toContain('Clean-up');
    expect(text).not.toMatch(/https|abc123|#fff|<p>/);
  });

  it('stops at a length limit', () => {
    expect(textOfData({ a: 'x'.repeat(5000) }, 100).length).toBeLessThanOrEqual(100);
  });
});

describe('buildSearchIndex', () => {
  it('indexes classes, stacks, screens, widgets, templates and files, and leaves out deleted things', async () => {
    const store = createMemoryStore();
    const repo = createRepo(store);
    const cls = await repo.classes.create({ title: 'Div 9' });
    const { stack, screen } = await repo.stacks.create({ title: 'Science lab', classId: cls.id });
    await repo.stacks.update(stack.id, { unit: 'Matter' });
    const second = await repo.screens.create(stack.id, { title: 'Safety first' });
    const w = await repo.widgets.add({ stackId: stack.id, screenId: second.id, type: 'text', w: 300, h: 200, data: { text: 'Wear your goggles' } });
    await repo.widgets.add({ stackId: stack.id, screenId: screen.id, type: 'clock', w: 200, h: 100 });
    const gone = await repo.stacks.create({ title: 'Old science' });
    await repo.widgets.add({ stackId: gone.stack.id, screenId: gone.screen.id, type: 'text', w: 300, h: 200, data: { text: 'goggles too' } });
    await repo.stacks.trash(gone.stack.id);
    await repo.files.add({ name: 'Goggles poster.png', mime: 'image/png', bytes: new Uint8Array([1]) });
    await repo.templates.save(stack.id, { name: 'Lab day', description: 'Our routine', category: 'stem' });

    const index = await buildSearchIndex(store, { typeName: (t) => (t === 'text' ? 'Text' : t) });
    const goggles = searchItems(index, 'goggles');
    expect(goggles.map((h) => h.item.kind).sort()).toEqual(['file', 'widget']);
    const hit = goggles.find((h) => h.item.kind === 'widget')!.item;
    expect(hit).toMatchObject({ stackId: stack.id, screenId: second.id, widgetId: w.id, title: 'Wear your goggles' });
    expect(hit.subtitle).toBe('Text · Safety first · Science lab');
    expect(searchItems(index, 'safety')[0]!.item).toMatchObject({ kind: 'screen', stackId: stack.id, screenId: second.id });
    expect(searchItems(index, 'div 9').map((h) => h.item.kind).sort()).toEqual(['class', 'stack']);
    expect(searchItems(index, 'matter')[0]!.item.kind).toBe('stack');
    expect(searchItems(index, 'lab day')[0]!.item).toMatchObject({ kind: 'template' });
    expect(searchItems(index, 'old science')).toEqual([]);
    expect(searchItems(index, 'clock')).toEqual([]); // widgets are found by their words, not their type
  });
});
