// Group organizer: moving students between groups, and sets of groups kept by name.

/** Move a student into group `to` (-1: out of every group). Returns new groups. */
export function moveTo(groups, id, to) {
  const next = groups.map((g) => g.filter((x) => x !== id));
  if (to >= 0 && to < next.length) next[to] = [...next[to], id];
  return next;
}

/** Students on the list who aren't in any group (new students, or ones taken out). */
export function ungrouped(students, groups) {
  const inGroups = new Set(groups.flat());
  return students.filter((s) => !inGroups.has(s.id));
}

/** Drop ids of students no longer on the list (they left the class). */
export function prune(groups, students) {
  const ids = new Set(students.map((s) => s.id));
  return groups.map((g) => g.filter((id) => ids.has(id)));
}

/** Save the current groups as a set (replacing one with the same name). */
export function saveSet(sets, name, groups, titles) {
  const clean = name.trim().slice(0, 60);
  if (!clean) return sets;
  const set = { name: clean, groups: groups.map((g) => [...g]), titles: [...titles] };
  const i = sets.findIndex((x) => x.name.toLocaleLowerCase() === clean.toLocaleLowerCase());
  return i >= 0 ? sets.map((x, k) => (k === i ? set : x)) : [...sets, set].slice(-20);
}
