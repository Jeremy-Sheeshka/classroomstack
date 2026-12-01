// Class list helpers: reading names a teacher pastes in, fair random picks, and groups.
import type { Student } from './schemas.ts';

export type Rng = () => number;

/** Small, fast, repeatable random numbers (mulberry32). */
export function seededRandom(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const defaultRng: Rng = () => {
  const c = globalThis.crypto;
  if (c?.getRandomValues) return c.getRandomValues(new Uint32Array(1))[0]! / 4294967296;
  return Math.random();
};

/**
 * Names pasted by a teacher: one per line, or separated by commas/semicolons/tabs.
 * A spreadsheet column with a "Name" header also works. Duplicates (any case) and blanks are dropped.
 */
export function parseNames(text: string): string[] {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  let cells: string[];
  const header = lines[0]?.split(/[,;\t]/).map((h) => h.trim().toLowerCase());
  const nameCol = header ? header.findIndex((h) => ['name', 'names', 'student', 'student name', 'first name'].includes(h)) : -1;
  if (nameCol >= 0 && lines.length > 1) {
    cells = lines.slice(1).map((l) => l.split(/[,;\t]/)[nameCol]?.trim() ?? '');
  } else {
    cells = lines.flatMap((l) => l.split(/[,;\t]/)).map((c) => c.trim());
  }
  const seen = new Set<string>();
  const out: string[] = [];
  for (const c of cells) {
    const name = c.replace(/\s+/g, ' ').slice(0, 80);
    const k = name.toLocaleLowerCase();
    if (!name || seen.has(k)) continue;
    seen.add(k);
    out.push(name);
  }
  return out;
}

/** The least a person needs for picking and grouping (a whole Student works, and so does a test's { id, name }). */
type Person = Pick<Student, 'id'> & Partial<Pick<Student, 'hidden'>>;
const present = <T extends Person>(students: T[]) => students.filter((s) => !s.hidden);

/** A random present student not in `exclude`; null when everyone has had a turn. */
export function pickRandom<T extends Person>(students: T[], opts: { exclude?: Set<string>; rng?: Rng } = {}): T | null {
  const pool = present(students).filter((s) => !opts.exclude?.has(s.id));
  if (!pool.length) return null;
  const rng = opts.rng ?? defaultRng;
  return pool[Math.floor(rng() * pool.length)] ?? null;
}

export function shuffle<T>(items: T[], rng: Rng = defaultRng): T[] {
  const a = items.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

/** Split present students into `count` groups, or groups of about `size`; sizes differ by at most one. */
export function makeGroups<T extends Person>(students: T[], opts: { count?: number; size?: number; rng?: Rng }): T[][] {
  const pool = shuffle(present(students), opts.rng);
  if (!pool.length) return [];
  const count = Math.max(1, Math.min(pool.length, opts.count ?? Math.ceil(pool.length / Math.max(1, opts.size ?? 4))));
  const groups: T[][] = Array.from({ length: count }, () => []);
  pool.forEach((s, i) => groups[i % count]!.push(s));
  return groups;
}
