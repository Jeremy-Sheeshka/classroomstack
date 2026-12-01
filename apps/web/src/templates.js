import { TEMPLATE_IDS } from '@classroomstack/templates/meta';
import { tx, currentLocale } from './kit/i18n.js';

/**
 * A starter template's stack in the teacher's language: its titles, text, labels and questions go
 * through tx() (their French is in the phrases table). The teacher's own templates keep their words.
 */
export function localPayload(tpl) {
  if (!tpl || !TEMPLATE_IDS.includes(tpl.id) || currentLocale() === 'en-CA') return tpl && tpl.payload;
  const walk = (v) => (typeof v === 'string' ? tx(v)
    : Array.isArray(v) ? v.map(walk)
    : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, k === 'type' || k === 'format' ? x : walk(x)]))
    : v);
  return walk(tpl.payload);
}

export const TEMPLATE_CATEGORIES = [
  { id: 'all', label: 'All templates', icon: 'Widget Library', match: () => true },
  { id: 'classroom', label: 'Classroom', icon: 'Home', match: (s) => s.startsWith('classroom') },
  { id: 'language', label: 'Language', icon: 'Book', match: (s) => s.startsWith('language') },
  { id: 'stem', label: 'STEM', icon: 'Shapes', match: (s) => s.startsWith('stem') },
  { id: 'brain', label: 'Brain breaks', icon: 'Dice', match: (s) => s.startsWith('brain') },
  { id: 'back', label: 'Back to school', icon: 'Calendar', match: (s) => s.startsWith('back') },
  { id: 'games', label: 'Games', icon: 'Gamepad', match: (s) => s.startsWith('games') },
  { id: 'arts', label: 'Arts & music', icon: 'Music', match: (s) => s.startsWith('arts') },
  { id: 'daily', label: 'Daily', icon: 'Clock Face', match: (s) => s.startsWith('daily') },
  { id: 'sel', label: 'SEL', icon: 'Group Maker', match: (s) => s.startsWith('sel') },
  { id: 'teacher', label: 'Teacher', icon: 'Briefcase', match: (s) => s.startsWith('teacher') },
  { id: 'journals', label: 'Journals', icon: 'Note', match: (s) => s.startsWith('journal') },
  { id: 'math', label: 'Math', icon: 'Math', match: (s) => s.startsWith('math') },
  { id: 'other', label: 'Other', icon: 'Sparkle', match: (s) => !['classroom','language','stem','brain','back','games','arts','daily','sel','teacher','journal','math'].some((p) => s.startsWith(p)) }
];
export function prettify(slug) {
  return (slug || '').replace(/-v\d+$/, '').replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}
export function categoryOf(slug) {
  const c = TEMPLATE_CATEGORIES.find((x) => x.id !== 'all' && x.match(slug));
  return c || TEMPLATE_CATEGORIES[TEMPLATE_CATEGORIES.length - 1];
}
export function categoryIcon(slug) { return categoryOf(slug).icon; }
