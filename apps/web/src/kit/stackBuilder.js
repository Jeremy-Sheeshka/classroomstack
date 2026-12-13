import { BOARD } from '@classroomstack/core';
import { CLASSROOM_GROUPS, TOOL_BY_TYPE } from '@classroomstack/catalog';
import { t, tx } from './i18n.js';

const accessories = new Set(CLASSROOM_GROUPS.filter(g => g.onStack).flatMap(g => g.types));
export const toolName = tool => tx(TOOL_BY_TYPE[tool.type].name);
export const screenName = screen => screen.map(toolName).join(' + ');

// Leave room for the presentation controls above and navigation below. Keep
// accessories like the lock and ruler at their natural proportions.
export function screenRect(type, index, count) {
  const def = TOOL_BY_TYPE[type];
  const natural = accessories.has(type) || def?.clear;
  const columns = Math.min(2, count);
  const width = BOARD.w / columns;
  const height = count > 2 ? (BOARD.h - 136) / 2 : BOARD.h - 136;
  const scale = natural ? Math.min(1, (width - 48) / def.w, (height - 24) / def.h) : 1;
  const w = natural ? def.w * scale : width - 48;
  const h = natural ? def.h * scale : height - 24;
  const x = (index % columns) * width + (width - w) / 2;
  const y = 68 + Math.floor(index / columns) * height + (height - h) / 2;
  return { x, y, w, h };
}

// A regular template payload lets the repo save the whole lesson in one transaction.
export function buildLesson(title, screens) {
  return {
    format: 'classroomstack-template', version: 1,
    stack: { title: title.trim() || screenName(screens[0]) },
    screens: screens.map(screen => ({ title: screenName(screen), widgets: screen.map((tool, i) => ({
      ...tool, ...screenRect(tool.type, i, screen.length), z: i + 1,
    })) })),
  };
}

export function fractionLesson() {
  return [
    [{ type: 'text', data: { text: t('builder.half') } }, { type: 'fraction-strips', data: { shaded: { 2: [0] } } }],
    [{ type: 'fraction-circles', data: { circles: [{ d: 2, on: [0] }, { d: 4, on: [] }] } }],
    [{ type: 'text', data: { text: t('builder.explain') } }, { type: 'timer', data: { durationMs: 120000 } }],
  ];
}
