// Participation: who has shared today, and a fair pick of who's next (someone with the fewest turns,
// not the student picked just before).

/** The students with the fewest turns, leaving out `last` when anyone else is left. */
export function fairPool(students, counts, last = null) {
  if (!students.length) return [];
  const min = Math.min(...students.map((s) => counts[s.id] || 0));
  const fewest = students.filter((s) => (counts[s.id] || 0) === min);
  const others = fewest.filter((s) => s.id !== last);
  return others.length ? others : fewest;
}

/** A day's tallies (and the days before) as CSV rows: Name, then one column per day, newest first. */
export function tallyRows(students, today, counts, history) {
  const days = [today, ...Object.keys(history || {}).filter((d) => d !== today).sort().reverse()];
  const total = (day, id) => (history[day]?.[id] || 0) + (day === today ? counts[id] || 0 : 0);
  const header = ['Name', ...days];
  return [header, ...students.map((s) => [s.name, ...days.map((d) => total(d, s.id))])];
}

/** Keep the most recent `n` days of history. */
export function trimHistory(history, n = 30) {
  const keep = Object.keys(history).sort().slice(-n);
  return Object.fromEntries(keep.map((d) => [d, history[d]]));
}
