import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TOOLS, TOOL_CATEGORIES } from '../src/index.js';

const SLUG = /^[a-z][a-z0-9-]{1,47}$/;

test('every tool has a valid, unique type slug', () => {
  const seen = new Set();
  for (const t of TOOLS) {
    assert.match(t.type, SLUG, t.type);
    assert.ok(!seen.has(t.type), 'duplicate ' + t.type);
    seen.add(t.type);
  }
});

test('every tool has a name, description, size, icon and known category', () => {
  const cats = new Set(TOOL_CATEGORIES.map((c) => c.id));
  for (const t of TOOLS) {
    assert.ok(t.name && t.description && t.icon, t.type);
    assert.ok(t.w >= 40 && t.h >= 40, t.type);
    assert.ok(cats.has(t.category), `${t.type}: unknown category ${t.category}`);
    assert.ok(['stable', 'beta', 'planned'].includes(t.status), t.type);
    assert.ok(!/\b(color|center|favorite|behavior|gray)\b/i.test(t.description), `${t.type}: use Canadian spelling`);
  }
});
