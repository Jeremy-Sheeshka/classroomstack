import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STARTER_TEMPLATES } from '../src/index.js';
import { TEMPLATE_META } from '../src/meta.js';
import { TOOL_BY_TYPE } from '@classroomstack/catalog';
import { TemplatePayloadSchema } from '@classroomstack/core';

const BOARD = { w: 1600, h: 900 };
const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

test('the light index (meta.js) lists every template with its category, in order', () => {
  assert.deepEqual(TEMPLATE_META, STARTER_TEMPLATES.map((t) => ({ id: t.id, category: t.category })));
});

test('ids are unique slugs', () => {
  const ids = STARTER_TEMPLATES.map((t) => t.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) assert.match(id, /^[a-z0-9-]+$/);
});

for (const t of STARTER_TEMPLATES) {
  test(`${t.name}: valid, uses only stable tools, fits the board, nothing overlaps`, () => {
    TemplatePayloadSchema.parse(t.payload);
    assert.ok(t.description && t.category);
    for (const screen of t.payload.screens) {
      const ws = [...screen.widgets, ...t.payload.stackWidgets];
      for (const w of ws) {
        const tool = TOOL_BY_TYPE[w.type];
        assert.ok(tool, `${t.id}: unknown widget ${w.type}`);
        assert.equal(tool.status, 'stable', `${t.id}: ${w.type} is ${tool.status}`);
        assert.ok(w.x >= 0 && w.y >= 0 && w.x + w.w <= BOARD.w && w.y + w.h <= BOARD.h, `${t.id}/${screen.title}: ${w.type} is off the board`);
      }
      for (let i = 0; i < ws.length; i++) for (let j = i + 1; j < ws.length; j++) {
        assert.ok(!overlap(ws[i], ws[j]), `${t.id}/${screen.title}: ${ws[i].type} overlaps ${ws[j].type}`);
      }
    }
    const words = [t.name, t.description, t.payload.stack.title, t.payload.stack.notes];
    for (const screen of t.payload.screens) {
      words.push(screen.title);
      for (const w of screen.widgets) words.push(w.title || '', w.data.text || '', w.data.question || '', w.data.label || '', ...(w.data.options || []), ...(w.data.prompts || []));
    }
    assert.ok(!/\b(color|center|favorite|behavior|gray|mom)\b/i.test(words.join(' ')), `${t.id}: use Canadian spelling in what teachers see`);
  });
}
