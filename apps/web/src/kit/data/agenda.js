// Agenda: "Step | minutes" lines → steps, and today's steps from the planner.

/** "Mini lesson | 15" → { text, minutes } (minutes 0 when there are none). */
export function parseStep(line) {
  const m = /^(.*?)\s*\|\s*(\d+(?:[.,]\d+)?)\s*(?:min)?\s*$/i.exec(line || '');
  if (!m) return { text: (line || '').trim(), minutes: 0 };
  return { text: m[1].trim(), minutes: Math.min(240, Number(m[2].replace(',', '.'))) };
}
export const stepLine = (s) => (s.minutes ? `${s.text} | ${s.minutes}` : s.text);

/**
 * Today's steps from the planner: each period with something planned (its notes, else the stack it
 * links), in order, as "Period: notes", with the period's length in minutes when it has times.
 */
export function plannerSteps(periods, times, cells, weekday, stackTitle = () => '') {
  if (weekday > 4) return [];
  const out = [];
  periods.forEach((p, i) => {
    const cell = cells[`${weekday}:${i}`];
    if (!cell) return;
    const what = (cell.text || '').split('\n')[0].trim() || (cell.stackId ? stackTitle(cell.stackId) : '');
    if (!what) return;
    const t = times[i] || {};
    const minutes = t.start != null && t.end != null && t.end > t.start ? t.end - t.start : 0;
    out.push({ text: `${p.label}: ${what}`, minutes });
  });
  return out;
}
