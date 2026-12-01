#!/usr/bin/env node
// D07: every competitor feature (ClassroomScreen, TeacherStack, Lesson Launchpad, Gynzy, TeacherScreen:
// COMPETITOR_FEATURES) is covered by a stable tool or app feature.
import { TOOLS, FEATURES, COMPETITOR_FEATURES } from '@classroomstack/catalog';

const covers = new Map();
for (const e of [...TOOLS.map((t) => ({ ...t, kind: 'tool', id: t.type })), ...FEATURES.map((f) => ({ ...f, kind: 'feature' }))]) {
  for (const p of e.parity || []) {
    if (!covers.has(p)) covers.set(p, []);
    covers.get(p).push(e);
  }
}
const rank = { stable: 2, beta: 1, planned: 0 };
let missing = 0;
const rows = COMPETITOR_FEATURES.map((c) => {
  const by = (covers.get(c.id) || []).sort((a, b) => rank[b.status] - rank[a.status]);
  const best = by[0];
  const ok = best && best.status === 'stable';
  if (!ok) missing++;
  return `${ok ? 'OK  ' : best ? best.status.toUpperCase().padEnd(4) : 'NONE'}  ${c.name}${best ? `  ->  ${best.name}${best.item ? ` (${best.item})` : ''}` : ''}`;
});
const verbose = process.argv.includes('--list');
if (verbose || missing) for (const r of rows.filter((r) => verbose || !r.startsWith('OK'))) console.log(r);
console.log(`parity: ${COMPETITOR_FEATURES.length - missing}/${COMPETITOR_FEATURES.length} competitor features covered by stable work`);
process.exitCode = missing ? 1 : 0;
