export { TOOLS, TOOL_BY_TYPE } from './tools.js';
export { FEATURES } from './features.js';
export { COMPETITOR_FEATURES } from './parity.js';
export { PLANS, PLAN_BY_ID } from './plans.js';

export const TOOL_CATEGORIES = [
  { id: 'time', label: 'Time' },
  { id: 'people', label: 'People' },
  { id: 'signals', label: 'Signals and routines' },
  { id: 'engagement', label: 'Engagement' },
  { id: 'math', label: 'Math' },
  { id: 'words', label: 'Words and reading' },
  { id: 'games', label: 'Games' },
  { id: 'content', label: 'Content' },
  { id: 'make', label: 'Make and print' },
  { id: 'music', label: 'Music and art' },
  { id: 'maps', label: 'Maps' },
  { id: 'screen', label: 'Screen' },
  { id: 'library', label: 'Library' },
  { id: 'activity', label: 'Activities' },
];

/** Tools a teacher can add (planned items stay hidden). */
export function visibleTools(tools) {
  return tools.filter((t) => t.status !== 'planned');
}
