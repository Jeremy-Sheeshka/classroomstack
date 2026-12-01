// Quick find: one ranked search over everything a teacher has made, plus whatever the app adds
// (tools, actions, starter templates). Pure functions, so every mode ranks the same way.
import type { Store } from './store.ts';

export interface SearchItem {
  id: string;
  kind: string;
  title: string;
  subtitle?: string;
  /** Other words that should find this: class, unit, tags. */
  keywords?: string;
  /** Words inside it (widget text, notes). Matches here rank lowest. */
  text?: string;
  /** A small nudge between near-equal results (recently opened, often used). */
  boost?: number;
}
export interface SearchHit<T extends SearchItem = SearchItem> { item: T; score: number }

export function normalizeText(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

interface Prepared { title: string; titleWords: string[]; keywords: string; keywordWords: string[]; text: string; textWords: string[] }
const words = (s: string) => s.split(/[^a-z0-9]+/).filter(Boolean);
const prepared = new WeakMap<SearchItem, Prepared>();
function prepare(item: SearchItem): Prepared {
  let p = prepared.get(item);
  if (!p) {
    const title = normalizeText(item.title), keywords = normalizeText(item.keywords ?? ''), text = normalizeText(item.text ?? '');
    p = { title, titleWords: words(title), keywords, keywordWords: words(keywords), text, textWords: words(text) };
    prepared.set(item, p);
  }
  return p;
}
/** The letters of `needle` appear in `hay` in order (tmr → timer). */
function inOrder(needle: string, hay: string): boolean {
  let i = 0;
  for (const ch of hay) if (ch === needle[i] && ++i === needle.length) return true;
  return false;
}

function scoreToken(t: string, p: Prepared): number {
  if (p.titleWords.some((w) => w.startsWith(t))) return 10;
  if (p.title.includes(t)) return 6;
  if (p.keywordWords.some((w) => w.startsWith(t))) return 5;
  if (t.length >= 3 && p.keywords.includes(t)) return 3;
  if (p.textWords.some((w) => w.startsWith(t))) return 3;
  if (t.length >= 3 && p.text.includes(t)) return 1.5;
  if (t.length >= 3 && inOrder(t, p.title.replace(/ /g, ''))) return 1;
  return 0;
}

/** Score one item for a query: 0 means no match. Every word in the query has to match somewhere. */
export function scoreItem(item: SearchItem, query: string): number {
  const q = normalizeText(query);
  const tokens = q.split(' ').filter(Boolean);
  if (!tokens.length) return 0;
  const p = prepare(item);
  let total = 0;
  for (const t of tokens) {
    const s = scoreToken(t, p);
    if (!s) return 0;
    total += s;
  }
  if (p.title === q) total += 20;
  else if (p.title.startsWith(q)) total += 8;
  return total + 0.5 / (1 + p.title.length) + (item.boost ?? 0);
}

export function searchItems<T extends SearchItem>(items: T[], query: string, opts: { limit?: number } = {}): SearchHit<T>[] {
  const hits: SearchHit<T>[] = [];
  for (const item of items) {
    const score = scoreItem(item, query);
    if (score > 0) hits.push({ item, score });
  }
  hits.sort((a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title));
  return opts.limit ? hits.slice(0, opts.limit) : hits;
}

// Keys whose values are never words a teacher would search for.
const SKIP_KEYS = new Set(['id', 'fileid', 'url', 'href', 'src', 'colour', 'color', 'background', 'sound', 'type', 'kind', 'fit', 'align',
  'mode', 'format', 'mime', 'icon', 'font', 'theme', 'grid', 'palette', 'votes', 'completed', 'strokes', 'points', 'blobkey']);
const NOT_WORDS = /^(?:https?:|data:|blob:|mailto:|#[0-9a-f]{3,8}$|\d{4}-\d{2}-\d{2}T)/i;
const LOOKS_LIKE_ID = /^[a-z0-9_-]{16,}$/i;

/** The searchable words inside a widget's data (text, prompts, questions, labels), up to `max` characters. */
export function textOfData(data: unknown, max = 600): string {
  const out: string[] = [];
  let len = 0;
  const visit = (v: unknown, key: string, depth: number): void => {
    if (len >= max || depth > 6) return;
    if (typeof v === 'string') {
      const trimmed = v.trim();
      if (!trimmed || NOT_WORDS.test(trimmed)) return;
      const clean = trimmed.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
      if (!clean || LOOKS_LIKE_ID.test(clean)) return;
      out.push(clean);
      len += clean.length + 1;
    } else if (Array.isArray(v)) {
      for (const x of v) visit(x, key, depth + 1);
    } else if (v && typeof v === 'object') {
      for (const [k, x] of Object.entries(v)) if (!SKIP_KEYS.has(k.toLowerCase())) visit(x, k, depth + 1);
    }
  };
  visit(data, '', 0);
  return out.join(' ').slice(0, max);
}

export interface IndexedItem extends SearchItem {
  stackId?: string;
  screenId?: string | null;
  widgetId?: string;
  classId?: string | null;
  templateId?: string;
  fileId?: string;
}

const DEFAULT_SCREEN_TITLE = /^screen \d+$/i;
const DAY = 86400000;

/** Everything the teacher has made, ready for `searchItems`. Deleted things are left out. */
export async function buildSearchIndex(store: Store, opts: { typeName?: (type: string) => string; now?: number } = {}): Promise<IndexedItem[]> {
  const typeName = opts.typeName ?? ((t: string) => t);
  const now = opts.now ?? Date.now();
  const [classes, stacks, screens, widgets, templates, files] = await Promise.all([
    store.list('classes'), store.list('stacks'), store.list('screens'), store.list('widgets'), store.list('templates'), store.list('files'),
  ]);
  const classTitle = new Map(classes.map((c) => [c.id, c.title]));
  const stackById = new Map(stacks.map((s) => [s.id, s]));
  const screenById = new Map(screens.filter((s) => stackById.has(s.stackId)).map((s) => [s.id, s]));
  const items: IndexedItem[] = [];

  for (const c of classes) items.push({ id: 'class:' + c.id, kind: 'class', title: c.title, subtitle: 'Class', text: c.notes, classId: c.id });
  for (const s of stacks) {
    const cls = s.classId ? classTitle.get(s.classId) ?? '' : '';
    const opened = s.lastOpenedAt ? Date.parse(s.lastOpenedAt) : 0;
    items.push({
      id: 'stack:' + s.id, kind: 'stack', title: s.title, subtitle: [cls || 'Not in a class', s.unit].filter(Boolean).join(' · '),
      keywords: [cls, s.unit].filter(Boolean).join(' '), text: s.notes, stackId: s.id, classId: s.classId,
      boost: opened ? Math.max(0, 1 - (now - opened) / (30 * DAY)) : 0,
    });
  }
  for (const s of screenById.values()) {
    if (DEFAULT_SCREEN_TITLE.test(s.title.trim())) continue;
    items.push({ id: 'screen:' + s.id, kind: 'screen', title: s.title, subtitle: stackById.get(s.stackId)!.title, text: s.notes, stackId: s.stackId, screenId: s.id });
  }
  for (const w of widgets) {
    const stack = stackById.get(w.stackId);
    if (!stack || (w.screenId && !screenById.has(w.screenId))) continue;
    const words = textOfData(w.data);
    const own = w.title?.trim() || '';
    if (!own && !words) continue;
    const where = w.screenId ? screenById.get(w.screenId)!.title : 'Every screen';
    items.push({
      id: 'widget:' + w.id, kind: 'widget', title: own || (words.length > 60 ? words.slice(0, 57).trimEnd() + '…' : words),
      subtitle: `${typeName(w.type)} · ${where} · ${stack.title}`, text: words, stackId: w.stackId, screenId: w.screenId, widgetId: w.id,
    });
  }
  for (const t of templates) items.push({ id: 'template:' + t.id, kind: 'template', title: t.name, subtitle: 'Your template', text: t.description, templateId: t.id });
  for (const f of files) items.push({ id: 'file:' + f.id, kind: 'file', title: f.name, subtitle: f.folder, keywords: f.tags.join(' '), fileId: f.id });
  return items;
}
