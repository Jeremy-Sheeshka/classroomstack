import { t, tl } from './i18n.js';
import { fractionLesson } from './stackBuilder.js';

const text = key => ({ type: 'text', data: { text: t('starters.' + key) } });
const timer = minutes => ({ type: 'timer', data: { durationMs: minutes * 60000 } });
const steps = (title, list) => ({ type: 'step-by-step', data: { title: t('starters.' + title), lines: tl('starters.' + list) } });
const ticket = key => ({ type: 'exit-ticket', data: { question: t('starters.' + key) } });

// Use the same editable draft as a teacher-built lesson. Construct a new plan for every visit.
export const starters = [
  { id: 'fractions', icon: 'fraction-strips', plan: fractionLesson },
  { id: 'morning', icon: 'teaching-clock', plan: () => [
    [text('welcome'), { type: 'timetable' }],
    [{ type: 'would-you-rather', data: { mode: 'qotd' } }, timer(3)],
    [text('partner'), { type: 'work-symbols', data: { current: 'partner' } }],
  ] },
  { id: 'independent', icon: 'grow-tree', plan: () => [
    [steps('independent', 'workSteps'), { type: 'work-symbols' }],
    [timer(15), { type: 'grow-tree', data: { goalTitle: t('starters.workTree'), cooldown: 1 } }],
    [ticket('reflect')],
  ] },
  { id: 'literacy', icon: 'word-builder', plan: () => [
    [text('read'), timer(10)],
    [text('vocabulary'), { type: 'word-builder' }],
    [text('write'), timer(5)],
  ] },
  { id: 'centres', icon: 'stations', plan: () => [
    [steps('centres', 'rotate'), { type: 'work-symbols', data: { current: 'group' } }],
    [{ type: 'stations', data: { numbered: true, stations: tl('starters.stations'), durationMs: 10 * 60000 } }],
    [ticket('reflect')],
  ] },
  { id: 'guest', icon: 'step-by-step', plan: () => [
    [text('guestWelcome'), { type: 'timetable' }],
    [steps('challenge', 'bridge'), timer(12)],
    [text('draw'), { type: 'draw' }],
    [ticket('bridgeTicket')],
  ] },
];
