import type { WidgetDoc } from './schemas.ts';
import { teachingSetup, treeSetup } from './share.ts';

// A teacher chooses what to clear. Do not infer answers from the contents of a text box.
const resets: Record<string, Record<string, unknown>> = {
  timer: { endsAt: null, remainingMs: null },
  stations: { endsAt: null, remainingMs: null, rotation: 0 },
  'learning-goals': { done: [] }, 'step-by-step': { shown: 1 }, cover: { revealed: false },
  'name-picker': { pickedIds: [], last: null }, 'group-maker': { groups: [] },
  participation: { taskChecks: [], counts: {}, day: null, history: {}, last: null },
  'grow-tree': { trees: [], currentId: '', view: 'tree' },
  pdf: { ink: {}, page: 1 }, draw: { strokes: [] }, 'sticky-notes': { notes: [] },
  'fraction-strips': { shaded: {} }, 'fraction-circles': {},
  'number-line': { jumps: [], revealed: [] }, 'hundreds-chart': { marks: {}, covered: {} },
  'base-ten': { pieces: [] }, 'word-builder': { pieces: [] }, 'flip-tiles': { flipped: [] },
  'random-number': { used: [], last: null }, 'word-guess': { guessed: [] },
  'letter-grid': { found: [], best: {}, result: null, endsAt: null, remainingMs: null },
  'number-grid': { found: [], best: {}, result: null, endsAt: null, remainingMs: null },
  scoreboard: {}, 'quiz-board': { scores: [0, 0, 0, 0, 0, 0], used: [], open: '', shown: false },
  'tic-tac-toe': {}, 'connect-four': {}, 'dots-boxes': { lines: {}, boxes: {}, turn: 0, last: '' },
  sudoku: { entries: [], checked: false }, 'would-you-rather': { votes: [0, 0] },
};

export const resettableTools = Object.keys(resets);
export interface SessionOptions {
  classId: string | null;
  title: string;
  reset: string[];
}

export function sessionData(widget: WidgetDoc, options: SessionOptions, differentClass: boolean): WidgetDoc['data'] {
  const { type, data } = widget;
  // Never transfer live room access or a different group's roster through a fresh session.
  const setup = differentClass || Object.hasOwn(data, 'room') ? teachingSetup(type, data) : data;
  if (type === 'lock') return { ...setup, locked: false };
  if (!options.reset.includes(type) || !Object.hasOwn(resets, type)) return setup;
  if (['tic-tac-toe', 'connect-four'].includes(type)) return {};
  if (type === 'fraction-circles') {
    const circles = Array.isArray(data.circles) ? data.circles : [{ d: 4 }, { d: 8 }];
    return { ...setup, circles: circles.map(c => ({ ...c, on: [] })) };
  }
  if (type === 'scoreboard' && Array.isArray(setup.teams)) {
    return { ...setup, teams: setup.teams.map(team => ({ ...team, score: 0 })) };
  }
  if (type === 'grow-tree') return { ...treeSetup(data), ...resets[type] };
  return { ...setup, ...resets[type] };
}
