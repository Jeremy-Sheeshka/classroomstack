import { TOOL_BY_TYPE } from './tools.js';
export { TOOLS, TOOL_BY_TYPE } from './tools.js';

// The current product offering. Keep the full type registry above to read existing boards and backups.
// The reviewed toolset: tools a teacher can open and use partway through a lesson, with nothing to type in first
// (the owner's review, December 2026), in the groups the home page shows.
// The tools offered to teachers (the December 2026 review, widened on 9 December at the owner's request, with
// the number grid added and Work symbols, Noise meter and Webcam taken out again the same day),
// grouped the way a teacher reaches for them. Every other registered tool still opens from older boards
// and backups, but isn't offered.
export const CLASSROOM_GROUPS = [
  { id: 'class', label: 'Your class', types: ['timer', 'name-picker', 'group-maker', 'participation', 'grow-tree'] },
  { id: 'games', label: 'Games', types: ['random-number', 'dice', 'letter-grid', 'number-grid', 'word-guess', 'scoreboard', 'hot-potato'] },
  { id: 'math', label: 'Math', types: ['teaching-clock', 'number-line', 'fraction-strips', 'base-ten', 'hundreds-chart'] },
  { id: 'show', label: 'Show', types: ['text', 'video', 'embed'] },
  { id: 'maps', label: 'Maps', types: ['canada-map', 'world-map'] },
  { id: 'make', label: 'Make and print', types: ['poster', 'certificates'] },
].map(group => ({ ...group, tools: group.types.map(type => TOOL_BY_TYPE[type]) }));
export const CLASSROOM_TOOLS = CLASSROOM_GROUPS.flatMap(group => group.tools);
export const isClassroomTool = type => CLASSROOM_TOOLS.some(tool => tool.type === type);
export { FEATURES } from './features.js';
export { COMPETITOR_FEATURES } from './parity.js';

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

/** Reviewed tools from a list of registered types. */
export function visibleTools(tools) {
  return tools.filter((t) => isClassroomTool(t.type));
}
