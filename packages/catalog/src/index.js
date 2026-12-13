import { TOOL_BY_TYPE } from './tools.js';
export { TOOLS, TOOL_BY_TYPE } from './tools.js';

// The current product offering. Keep the full type registry above to read existing boards and backups.
// The reviewed toolset: tools a teacher can open and use partway through a lesson, with nothing to type in first
// (the owner's review, December 2026), in the groups the home page shows.
// The tools offered to teachers (the December 2026 review, widened on 9 December at the owner's request, with
// the number grid added and Work symbols, Noise meter, Webcam and Hot potato taken out again the same day),
// grouped the way a teacher reaches for them. Every other registered tool still opens from older boards
// and backups, but isn't offered.
export const CLASSROOM_GROUPS = [
  { id: 'class', label: 'Your class', types: ['timer', 'name-picker', 'group-maker', 'participation', 'grow-tree', 'stations', 'learning-goals'] },
  { id: 'games', label: 'Games', types: ['random-number', 'dice', 'letter-grid', 'number-grid', 'word-guess', 'scoreboard', 'math-champion', 'quiz-board', 'flip-tiles'] },
  { id: 'brain', label: 'Brain breaks', types: ['tic-tac-toe', 'connect-four', 'dots-boxes', 'sudoku'] },
  { id: 'math', label: 'Math', types: ['teaching-clock', 'number-line', 'fraction-strips', 'base-ten', 'hundreds-chart', 'fraction-circles', 'number-bonds', 'money', 'problem-generator', 'calculator', 'graph-maker'] },
  { id: 'shapes', label: 'Shapes and measuring', types: ['geoboard', 'pattern-blocks', 'coordinate-grid', 'ruler', 'protractor'] },
  { id: 'words', label: 'Words', types: ['word-builder', 'bubble-letters'] },
  { id: 'show', label: 'Show', types: ['text', 'video', 'embed', 'step-by-step', 'sticky-notes', 'venn', 'draw'] },
  { id: 'music', label: 'Music and art', types: ['piano', 'xylophone', 'metronome', 'tuner', 'rhythm-builder', 'note-reading', 'pixel-art'] },
  { id: 'maps', label: 'Maps', types: ['canada-map', 'world-map'] },
  { id: 'make', label: 'Make and print', types: ['poster', 'certificates'] },
  // these work beside other tools, so they open on a stack rather than on their own
  { id: 'stack', label: 'On a stack', onStack: true, types: ['lock', 'background', 'cover', 'link', 'sticker'] },
].map(group => ({ ...group, tools: group.types.map(type => TOOL_BY_TYPE[type]) }));
export const CLASSROOM_TOOLS = CLASSROOM_GROUPS.flatMap(group => group.tools);
// Prioritize tools for teaching, leaving the website’s animated sequence in catalogue order.
const order = ['class', 'show', 'math', 'shapes', 'words', 'games', 'music', 'maps', 'brain', 'make', 'stack'];
export const TEACHING_GROUPS = [...CLASSROOM_GROUPS].sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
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
