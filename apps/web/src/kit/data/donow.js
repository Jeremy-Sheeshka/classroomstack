// Do now: which warm-up shows today. One per weekday (Monday to Friday), or a list that moves on by
// one each school day. A line is "Task | answer" (the answer is optional).

/** "Task | answer" → { task, answer }. */
export function splitTask(line) {
  const i = (line || '').lastIndexOf(' | ');
  return i < 0 ? { task: (line || '').trim(), answer: '' } : { task: line.slice(0, i).trim(), answer: line.slice(i + 3).trim() };
}

/** Monday 0 … Sunday 6 for a YYYY-MM-DD date. */
export const weekdayOf = (date) => (new Date(date + 'T12:00:00').getDay() + 6) % 7;

/** School days (Monday to Friday) from one date to a later one, not counting the first. */
export function schoolDaysBetween(from, to) {
  if (!from || !to || to <= from) return 0;
  let n = 0;
  const d = new Date(from + 'T12:00:00');
  const end = new Date(to + 'T12:00:00');
  while (d < end && n < 400) { d.setDate(d.getDate() + 1); if (d.getDay() % 6 !== 0) n++; }
  return n;
}

/**
 * Today's task. week: five lines, Monday to Friday (weekends show Friday's). list: the line `index`,
 * moved on by the school days since `since` (the day `index` was set), wrapping around.
 */
export function todaysTask({ mode, week, list, index, since }, today) {
  if (mode === 'list') {
    const lines = (list || []).filter((l) => l.trim());
    if (!lines.length) return { task: '', answer: '', index: 0 };
    const i = (((index || 0) + schoolDaysBetween(since, today)) % lines.length + lines.length) % lines.length;
    return { ...splitTask(lines[i]), index: i };
  }
  const day = Math.min(4, weekdayOf(today));
  return { ...splitTask((week || [])[day] || ''), index: day };
}
