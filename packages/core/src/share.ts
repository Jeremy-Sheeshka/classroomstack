import type { TemplatePayload } from './schemas.ts';

type SharedWidget = TemplatePayload['stackWidgets'][number];

// These tools mix reusable lesson settings with records of a particular class or live room.
// Carry only their teaching setup into a public copy. Full backups keep the original data.
const setupKeys: Record<string, readonly string[]> = {
  participation: [],
  'name-picker': ['useClass', 'noRepeats', 'mode'],
  'class-list': ['title'],
  'roll-call': [],
  'group-maker': ['by', 'count', 'size'],
  seating: ['desks'],
  'classroom-jobs': ['jobs'],
  dismissal: ['groups'],
  'hall-pass': ['max', 'place'],
  lunch: ['choices'],
  'check-in': ['set', 'question'],
  stations: ['stations', 'numbered', 'durationMs', 'sound', 'autoNext'],
  'birthday-cake': [],
  certificates: ['title', 'design', 'colour', 'awards', 'paper'],
  rubric: ['title', 'levels', 'rows'],
  'class-points': ['goal', 'reward'],
  scoreboard: ['step', 'goal'],
  'quiz-board': ['text', 'teams'],
  'tic-tac-toe': [],
  'connect-four': [],
  checkers: [],
  'playing-cards': ['mode', 'count', 'op', 'faces', 'negRed'],
  'would-you-rather': ['mode', 'lists'],
  poll: ['question', 'options', 'showResults'],
  'exit-ticket': ['question'],
  'word-cloud': ['question'],
  buzzers: ['teams'],
  'quiz-game': ['lines', 'seconds'],
};

export function teachingSetup(type: string, data: SharedWidget['data']) {
  const keys = Object.hasOwn(setupKeys, type) ? setupKeys[type] : undefined;
  if (!keys) return data;
  return Object.fromEntries(keys.filter(key => Object.hasOwn(data, key)).map(key => [key, data[key]]));
}

// A single tool can contain named forests for several classes. Only the visible
// goal belongs in a shared lesson. The client and server can both apply this.
export function treeSetup(data: SharedWidget['data']) {
  const trees = Array.isArray(data.trees) ? data.trees : [];
  const tree = trees.find(t => t?.id === data.currentId) ?? trees.at(-1);
  return {
    classSize: tree?.target ?? data.classSize ?? 24,
    shared: tree?.shared ?? data.shared ?? false,
    goalTitle: tree?.title ?? data.goalTitle ?? '',
    cooldown: data.cooldown ?? 6,
  };
}

function shareWidget(widget: SharedWidget): SharedWidget {
  const data = widget.type === 'grow-tree' ? treeSetup(widget.data) : teachingSetup(widget.type, widget.data);
  return { ...widget, data };
}

/** Prepare only a shared copy. Teacher-authored screen content and files are visible to recipients. */
export function publicStackTemplate(payload: TemplatePayload): TemplatePayload {
  return {
    ...payload,
    stack: { ...payload.stack, notes: '' },
    screens: payload.screens.map((screen) => ({ ...screen, notes: '', widgets: screen.widgets.map(shareWidget) })),
    stackWidgets: payload.stackWidgets.map(shareWidget),
  };
}
