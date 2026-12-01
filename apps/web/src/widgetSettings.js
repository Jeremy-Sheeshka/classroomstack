// Per-widget settings schemas: each field describes an editable data key.
import { plain } from '@classroomstack/core';
export function getPath(obj, key) {
  return key.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
}
export function setPath(obj, key, val) {
  const parts = key.split('.');
  let o = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    if (o[parts[i]] == null || typeof o[parts[i]] !== 'object') o[parts[i]] = {};
    o = o[parts[i]];
  }
  o[parts[parts.length - 1]] = val;
}

const F = (key, label, type, extra) => Object.assign({ key, label, type }, extra || {});
const minutes = (key = 'durationMs') => ({ key, label: 'Minutes', type: 'number', min: 0.25, step: 0.25, get: (d) => Math.round(((getPath(d, key) || 0) / 60000) * 100) / 100, set: (d, v) => setPath(d, key, Math.max(15000, Math.round(Number(v || 0) * 60000))) });
const SOUND_OPTIONS = [{ value: 'chime', label: 'Chime' }, { value: 'bell', label: 'Bell' }, { value: 'beep', label: 'Beeps' }, { value: 'gong', label: 'Gong' }, { value: 'none', label: 'No sound' }];
const ALIGN = [{ value: 'left', label: 'Left' }, { value: 'center', label: 'Centre' }, { value: 'right', label: 'Right' }];

// Per-widget settings. Keys are fields of the widget's own data (dot paths allowed).
export const SETTINGS_BY_TYPE = {
  text: [F('align', 'Alignment', 'select', { options: ALIGN }), F('colour', 'Text colour', 'color'), F('background', 'Background colour', 'color'), F('scroll', 'Scroll across like a news ticker', 'toggle'), F('speed', 'Scrolling speed', 'select', { options: [{ value: 'slow', label: 'Slow' }, { value: 'medium', label: 'Medium' }, { value: 'fast', label: 'Fast' }] })],
  timer: [F('label', 'Label', 'text'), minutes(), F('sound', 'Sound at the end', 'select', { options: SOUND_OPTIONS }), F('countUp', 'Keep counting after zero', 'toggle')],
  'visual-timer': [F('label', 'Label', 'text'), minutes(), F('look', 'Looks like', 'select', { options: [{ value: 'disc', label: 'A shrinking disc' }, { value: 'sand', label: 'A sand timer' }] }), F('colour', 'Colour', 'color'), F('sound', 'Sound at the end', 'select', { options: SOUND_OPTIONS })],
  'traffic-light': [F('labelRed', 'Red means', 'text'), F('labelYellow', 'Yellow means', 'text'), F('labelGreen', 'Green means', 'text')],
  clock: [
    F('face', 'Clock', 'select', { options: [{ value: 'digital', label: 'Digital' }, { value: 'analog', label: 'Analog' }, { value: 'both', label: 'Both' }] }),
    F('seconds', 'Show seconds', 'toggle'),
    F('date', 'Show the date', 'toggle'),
    F('hour24', 'Hours', 'select', { options: [{ value: null, label: 'Follow my setting' }, { value: false, label: '12-hour' }, { value: true, label: '24-hour' }] }),
  ],
  scoreboard: [F('step', 'Points per tap', 'number', { min: 1, step: 1 })],
  cover: [F('label', 'Words on the cover', 'text'), F('colour', 'Colour', 'color')],
  'noise-meter': [F('limit', 'Too loud at (0-100)', 'number', { min: 10, max: 100, step: 5 }), F('sensitivity', 'Microphone sensitivity', 'number', { min: 0.5, max: 3, step: 0.1 }), F('alertSound', 'Beep when too loud', 'toggle'), F('view', 'Show', 'select', { options: [{ value: 'meter', label: 'A face and a bar' }, { value: 'decibels', label: 'Decibels' }] }), F('goalMin', 'Minutes of quiet for a star', 'number', { min: 0.5, max: 30, step: 0.5 })],
  countdown: [F('title', 'Counting down to', 'text'), F('date', 'Date', 'date')],
  'name-picker': [F('useClass', 'Use the class list', 'toggle'), F('noRepeats', 'Everyone gets a turn before repeats', 'toggle')],
  'group-maker': [F('count', 'Number of groups', 'number', { min: 2, step: 1 })],
  'class-list': [F('title', 'Checklist title', 'text')],
  dice: [F('count', 'Number of dice', 'number', { min: 1, max: 6, step: 1 })],
  checklist: [F('title', 'Title', 'text'), F('dailyReset', 'Clear the ticks each morning', 'toggle')],
  'check-in': [F('question', 'Question', 'text'), F('set', 'Choices', 'select', { options: [{ value: 'feelings', label: 'Feelings' }, { value: 'energy', label: 'Energy' }, { value: 'thumbs', label: 'Thumbs' }] }), F('showResults', 'Show the results', 'toggle')],
  'class-points': [F('goal', 'Marbles to fill the jar', 'number', { min: 5, max: 200, step: 1 }), F('reward', 'Reward', 'text'), F('count', 'Marbles now', 'number', { min: 0, step: 1 })],
  webcam: [F('mirror', 'Mirror the picture', 'toggle')],
  flashcards: [F('factsMin', 'Math facts from', 'number', { min: 0, max: 20, step: 1 }), F('factsMax', 'Math facts up to', 'number', { min: 1, max: 20, step: 1 })],
  'base-ten': [F('mode', 'Blocks stand for', 'select', { options: [{ value: 'whole', label: 'Whole numbers' }, { value: 'decimal', label: 'Decimals (a flat is one whole)' }] }), F('showTotal', 'Show the total', 'toggle')],
  money: [F('mode', 'Mode', 'select', { options: [{ value: 'count', label: 'Count it' }, { value: 'change', label: 'Make change' }] }), F('showTotal', 'Show the total', 'toggle')],
  'word-builder': [F('caps', 'Capitals', 'toggle'), F('mode', 'Mode', 'select', { options: [{ value: 'tiles', label: 'Letter tiles' }, { value: 'boxes', label: 'Sound boxes' }] }), F('boxCount', 'Sound boxes', 'number', { min: 2, max: 6, step: 1 })],
  'fraction-strips': [F('label', 'Labels', 'select', { options: [{ value: 'fraction', label: 'Fractions' }, { value: 'decimal', label: 'Decimals' }, { value: 'percent', label: 'Percents' }, { value: 'none', label: 'No labels' }] })],
  'number-line': [F('mode', 'Numbers', 'select', { options: [{ value: 'whole', label: 'Whole numbers' }, { value: 'fraction', label: 'Fractions' }, { value: 'decimal', label: 'Decimals' }] }), F('from', 'From', 'number', { step: 1 }), F('to', 'To', 'number', { step: 1 }), F('parts', 'Parts in each 1 (fractions)', 'number', { min: 2, max: 12, step: 1 })],
  'teaching-clock': [F('digital', 'Show digital time', 'toggle'), F('words', 'Show the time in words', 'toggle'), F('h24', 'Show 24-hour time', 'toggle'), F('snap', 'Minute hand moves by', 'select', { options: [{ value: 1, label: '1 minute' }, { value: 5, label: '5 minutes' }, { value: 15, label: '15 minutes' }] })],
  music: [F('loop', 'Repeat', 'toggle'), F('volume', 'Volume (0 to 1)', 'number', { min: 0, max: 1, step: 0.05 })],
  gallery: [F('seconds', 'Seconds each picture', 'number', { min: 2, max: 120, step: 1 }), F('fit', 'Fit', 'select', { options: [{ value: 'cover', label: 'Fill the space' }, { value: 'contain', label: 'Show all of each picture' }] })],
  stations: [minutes(), F('autoNext', 'Move on by itself when time is up', 'toggle'), F('sound', 'Sound at the end', 'select', { options: SOUND_OPTIONS })],
  todos: [F('title', 'Title', 'text')],
  'tic-tac-toe': [F('names.X', 'First team', 'text'), F('names.O', 'Second team', 'text')],
  'drum-pad': [F('tempo', 'Tempo (beats per minute)', 'number', { min: 60, max: 160, step: 2 }), F('bars', 'Loop length', 'select', { options: [{ value: 1, label: '1 bar' }, { value: 2, label: '2 bars' }] })],
  image: [F('fit', 'Fit', 'select', { options: [{ value: 'contain', label: 'Show all of it' }, { value: 'cover', label: 'Fill the space' }] })],
  link: [F('url', 'Web address', 'text'), F('title', 'Button text', 'text')],
  video: [F('url', 'Video link (YouTube or Vimeo)', 'text')],
  embed: [F('url', 'Web address to show', 'text')],
  pdf: [F('title', 'Title', 'text')],
};

// Fields every widget has. scope 'widget' = a top-level widget field, not part of its own data.
export const COMMON_FIELDS = [
  F('title', 'Name on the board', 'text', { scope: 'widget' }),
  F('locked', 'Locked in place', 'toggle', { scope: 'widget' }),
  F('rotation', 'Turn (degrees)', 'number', { scope: 'widget', min: -180, max: 180, step: 5 }),
];

export function settingsFor(type) {
  return [...(SETTINGS_BY_TYPE[type] || []), ...COMMON_FIELDS];
}
export function fieldValue(widget, f) {
  if (f.scope === 'widget') return widget[f.key] ?? (f.type === 'toggle' ? false : '');
  return f.get ? f.get(widget.data || {}) : getPath(widget.data || {}, f.key);
}
/** Apply edited values: returns { data, widget } patches without touching the original objects. */
export function buildPatches(widget, fields, values) {
  const data = plain(widget.data || {});
  const top = {};
  for (const f of fields) {
    const v = values[f.key];
    if (f.scope === 'widget') top[f.key] = f.type === 'toggle' ? !!v : f.type === 'number' ? Math.max(f.min ?? -Infinity, Math.min(f.max ?? Infinity, Math.round(Number(v) || 0))) : (v === '' ? null : v);
    else if (f.set) f.set(data, v);
    else setPath(data, f.key, v);
  }
  return { data, widget: top };
}
