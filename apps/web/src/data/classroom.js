// Shared helpers for the My class area: which class is open, each class's behaviour buttons and
// periods (or the starter sets), and downloading a CSV.
import { ref, watch } from 'vue';
import { t, tl, currentLocale } from '../kit/i18n.js';

const KEY = 'cs.myClass';
const read = (k, d) => { try { return localStorage.getItem(k) || d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, v || ''); } catch { /* private window: just don't remember */ } };
export const chosenClass = ref(read(KEY, ''));
export const chosenTab = ref(read(KEY + '.tab', 'students'));
/** A lesson to open (the planner links to lessons). */
export const chosenLesson = ref('');
watch(chosenClass, (v) => write(KEY, v));
watch(chosenTab, (v) => write(KEY + '.tab', v));

const split = (line) => line.split('|').map((x) => x.trim());
// "concern" in English, "préoccupation" in French; anything else is positive (positive, positif)
const isConcern = (kind) => /^(c|pr[ée])/i.test(kind.trim());
/** "Kind | positive | 1 | 💛" lines → behaviour buttons. */
export function parseBehaviours(lines) {
  return lines.map(split).filter(([label]) => label).slice(0, 40).map(([label, kind = 'positive', points = '', emoji = '']) => ({
    label: label.slice(0, 60),
    kind: isConcern(kind) ? 'concern' : 'positive',
    points: Math.max(-100, Math.min(100, Math.round(Number(points) || (isConcern(kind) ? 0 : 1)))),
    emoji: emoji.slice(0, 8),
  }));
}
export const behavioursOf = (cls) => (cls && cls.behaviours && cls.behaviours.length ? cls.behaviours : parseBehaviours(tl('classroom.behaviour.starter')));
export const behaviourLines = (list) => list.map((b) => [b.label, t('classroom.behaviour.kindWord.' + b.kind), b.points, b.emoji].join(' | ')).join('\n');

/** "Period 1 | 9:05 | 10:00" lines → periods. */
export function parsePeriods(lines) {
  return lines.map(split).filter(([label]) => label).slice(0, 16).map(([label, start = '', end = '']) => ({ label: label.slice(0, 40), start: start.slice(0, 5), end: end.slice(0, 5) }));
}
export const periodsOf = (cls) => (cls && cls.periods && cls.periods.length ? cls.periods : parsePeriods(tl('classroom.planner.starterPeriods')));
export const periodLines = (list) => list.map((p) => [p.label, p.start, p.end].filter((x, i) => x || i === 0).join(' | ')).join('\n');

export const csvCell = (v) => { const s = String(v ?? ''); return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
export const csv = (rows) => rows.map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
export function download(name, text, type = 'text/csv;charset=utf-8') {
  const url = URL.createObjectURL(new Blob(['﻿' + text], { type })); // the BOM lets Excel read accents
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/** YYYY-MM-DD n days from a date. */
export function addDays(date, n) {
  const d = new Date(date + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
export const niceDate = (date, opts = { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) => new Date(date + 'T12:00:00Z').toLocaleDateString(currentLocale(), { ...opts, timeZone: 'UTC' });
