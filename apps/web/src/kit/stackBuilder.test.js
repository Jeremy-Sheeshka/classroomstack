import { expect, it } from 'vitest';
import { CLASSROOM_TOOLS } from '@classroomstack/catalog';
import { BOARD, createMemoryStore, createRepo } from '@classroomstack/core';
import { starters } from './starters.js';
import { icon } from '../icons.js';
import { buildLesson, fractionLesson, screenRect } from './stackBuilder.js';

it('every offered tool has a distinct icon on the board and the site', () => {
  const drawings = CLASSROOM_TOOLS.map(tool => icon(tool.icon, 24));
  expect(new Set(drawings).size).toBe(drawings.length);
  expect(drawings).not.toContain(icon('Widget Library', 24));
});

it('an unnamed lesson of every offered tool saves with independent, editable screens', async () => {
  const repo = createRepo(createMemoryStore());
  const tools = CLASSROOM_TOOLS.map(({ type }) => [{ type }]);
  const stack = await repo.templates.apply(buildLesson('  ', tools));
  expect(stack.title).toBe(CLASSROOM_TOOLS[0].name);
  const screens = await repo.screens.list(stack.id);
  expect(screens.map(s => s.title)).toEqual(CLASSROOM_TOOLS.map(t => t.name));
  expect(await repo.widgets.list(stack.id)).toHaveLength(tools.length);
});

it('sample prompts, shading and timer are stored on fresh copies of the lesson', async () => {
  const repo = createRepo(createMemoryStore());
  const lesson = buildLesson(' Fractions ', fractionLesson());
  const first = await repo.templates.apply(lesson);
  const second = await repo.templates.apply(lesson);
  const tools = await repo.widgets.list(first.id);
  expect(first.title).toBe('Fractions');
  expect(first.id).not.toBe(second.id);
  expect(tools.find(w => w.type === 'fraction-strips').data.shaded).toEqual({ 2: [0] });
  expect(tools.find(w => w.type === 'timer').data.durationMs).toBe(120000);
  expect(tools.find(w => w.type === 'text').data.text).toContain('half');
});

it('all six starters are editable lessons with independent tools, saved through the standard repo', async () => {
  const repo = createRepo(createMemoryStore());
  expect(starters).toHaveLength(6);
  for (const { id, plan } of starters) {
    const draft = plan();
    const stack = await repo.templates.apply(buildLesson(id, draft));
    expect(await repo.screens.list(stack.id)).toHaveLength(draft.length);
    expect(draft.every(s => s.length >= 1 && s.length <= 2)).toBe(true);
    expect(draft[0][0]).not.toBe(plan()[0][0]);
  }
});

it('fit leaves a gap between every tool and room for the board controls', () => {
  for (const tool of CLASSROOM_TOOLS) {
    for (const n of [1, 2, 3, 4]) {
      const cells = Array.from({ length: n }, (_, i) => screenRect(tool.type, i, n));
      for (const [i, a] of cells.entries()) {
        expect(a.y >= 80 && a.y + a.h <= BOARD.h - 80 && a.x > 0 && a.x + a.w < BOARD.w).toBe(true);
        for (const b of cells.slice(i + 1)) {
          expect(a.x + a.w < b.x || a.y + a.h < b.y).toBe(true);
        }
      }
    }
  }
});
