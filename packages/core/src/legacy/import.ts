// Import the owner's data from the old prototype into Classroom Stack: its "export backup" zip, a zip of
// its data folder, or the data folder itself (the export left out saved widgets and calendar events).
// The old format was shaped like ClassroomScreen's; this maps it onto the new model and leaves out
// anything that came from ClassroomScreen or Toy Theater (captured stickers, template pictures and
// backgrounds, Toy Theater activities), reporting each in plain words. The owner's own files (pictures,
// wallpapers, PDFs, sounds, gallery photos) go into the Library, where every tool can use them.
import { unzipSync, strFromU8 } from 'fflate';
import { ValidationError } from '../errors.ts';
import type { CollectionName } from '../schemas.ts';
import type { AnyDoc, Store } from '../store.ts';
import { CLASS_COLOURS } from '../repo/classes.ts';

type Rec = Record<string, unknown>;

/** Old widget type → new widget type. */
export const LEGACY_TYPES: Record<string, string> = {
  WIDGET_CLOCK_V1: 'clock', WIDGET_TIMER_V1: 'timer', WIDGET_DICE_V1: 'dice', WIDGET_POLL_V1: 'poll', WIDGET_TEXT_V1: 'text',
  WIDGET_TRAFFIC_LIGHT_V1: 'traffic-light', WIDGET_STICKER_V1: 'sticker', WIDGET_IMAGE_V1: 'image', WIDGET_TIMETABLE_V1: 'timetable',
  WIDGET_RANDOM_NAME_V1: 'name-picker', WIDGET_SOUND_LEVEL_V1: 'noise-meter', WIDGET_GROUP_MAKER_V1: 'group-maker',
  WIDGET_SCOREBOARD_V1: 'scoreboard', WIDGET_VIDEO_V1: 'video', WIDGET_VISUAL_TIMER_V1: 'visual-timer', WIDGET_DRAW_V1: 'draw',
  WIDGET_CALENDAR_V1: 'calendar', WIDGET_EVENT_COUNTDOWN_V1: 'countdown', WIDGET_STOPWATCH_V1: 'stopwatch', WIDGET_HYPERLINK_V1: 'link',
  WIDGET_WORK_SYMBOLS_V1: 'work-symbols', WIDGET_EMBED_V1: 'embed', WIDGET_QR_CODE_V1: 'qr-code', WIDGET_DOCUMENT_V1: 'document',
  WIDGET_LOCK_STACK_V1: 'lock', WIDGET_BACKGROUND_V1: 'background', WIDGET_CLASS_LIST_V1: 'class-list', WIDGET_CLASS_JOBS_V1: 'classroom-jobs',
  WIDGET_JOURNAL_V1: 'journal', WIDGET_KIDDLE_SEARCH_V1: 'kid-search', WIDGET_PIANO_V1: 'piano', WIDGET_CHROMATIC_TUNER_V1: 'tuner',
  WIDGET_PIXEL_ART_V1: 'pixel-art', WIDGET_METRONOME_V1: 'metronome', WIDGET_PROBLEM_GENERATOR_V1: 'problem-generator',
  WIDGET_PDF_VIEWER_V1: 'pdf', WIDGET_MUSIC_PLAYER_V1: 'music', WIDGET_IMAGE_GALLERY_V1: 'gallery',
};
/** Every reason the import gives for leaving something out (the app shows each, in English or French). */
export const LEFT_OUT = {
  activities: 'activities (not in Classroom Stack yet)',
  annotations: 'annotations',
  library: 'library tools (the Library replaces them)',
  unknown: 'unknown tools',
  stickers: 'captured stickers',
  templatePictures: 'template pictures',
  missingPictures: "your pictures whose files weren't in the backup (add them again)",
  backgrounds: 'screen backgrounds from another website',
  slideshows: 'background slideshows from another website',
  emptyStacks: 'stacks with nothing of yours left on them',
} as const;
const SKIP: Record<string, string> = {
  WIDGET_ACTIVITY_V1: LEFT_OUT.activities,
  WIDGET_ANNOTATION_V1: LEFT_OUT.annotations,
  WIDGET_WIDGET_LIBRARY_V1: LEFT_OUT.library, WIDGET_IMAGE_LIBRARY_V1: LEFT_OUT.library, WIDGET_STICKER_LIBRARY_V1: LEFT_OUT.library,
  WIDGET_PDF_LIBRARY_V1: LEFT_OUT.library, WIDGET_THEME_LIBRARY_V1: LEFT_OUT.library,
};

/** The old app's own file folders, and the Library folder each kind of file goes to. */
const OWN_DIRS = new Set(['images', 'pdf', 'wallpapers', 'stickers', 'media', 'galleries', 'uploads']);
const MIME: Record<string, string> = {
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp', '.svg': 'image/svg+xml',
  '.pdf': 'application/pdf', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.m4a': 'audio/mp4', '.mp4': 'video/mp4', '.webm': 'video/webm',
};
function libraryFolder(rel: string, mime: string): string | null {
  const [top, ...rest] = rel.split('/');
  if (top === 'uploads' && rest[0] === 'teams') return null; // pictures that came with another website's templates
  if (top === 'wallpapers') return '/Backgrounds';
  if (top === 'stickers') return '/Stickers';
  if (top === 'galleries') return rest.length > 1 ? `/Pictures/${rest[0]}` : '/Pictures';
  if (mime.startsWith('image/')) return '/Pictures';
  if (mime === 'application/pdf') return '/PDFs';
  if (mime.startsWith('audio/')) return '/Music';
  if (mime.startsWith('video/')) return '/Videos';
  return null;
}
/** A short, stable id from a path, so importing the same files twice finds them already here. */
function pathId(path: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < path.length; i++) h = Math.imul(h ^ path.charCodeAt(i), 0x01000193) >>> 0;
  return 'legacy-' + h.toString(36) + '-' + path.length.toString(36);
}
const typeName = (type: string) => type.charAt(0).toUpperCase() + type.slice(1).replace(/-/g, ' ');

export interface LegacyReport {
  imported: Record<string, number>;
  skipped: Record<string, number>;
  alreadyHere: number;
  trashedSkipped: number;
  /** Titles of stacks that started life as ClassroomScreen templates (you may want to delete them). */
  fromTemplates: string[];
}

const values = (v: unknown): Rec[] => (Array.isArray(v) ? v : v && typeof v === 'object' ? Object.values(v as Rec) : []).filter((x): x is Rec => !!x && typeof x === 'object');
const str = (v: unknown, fallback = '') => (typeof v === 'string' ? v : fallback);
const num = (v: unknown, fallback: number) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);
function iso(v: unknown, fallback: string): string {
  if (typeof v === 'number' && Number.isFinite(v)) return new Date(v).toISOString();
  if (typeof v === 'string' && !Number.isNaN(Date.parse(v))) return new Date(v).toISOString();
  return fallback;
}
function deltaToText(v: unknown): string {
  if (typeof v !== 'string') return '';
  try {
    const o = JSON.parse(v) as { ops?: { insert?: unknown }[] };
    if (o && Array.isArray(o.ops)) return o.ops.map((x) => (typeof x.insert === 'string' ? x.insert : '')).join('').replace(/\n+$/, '');
  } catch { /* plain text */ }
  return v;
}

/** The new widget data for an old widget; null data = keep defaults. */
function convertData(newType: string, w: Rec): Rec {
  const intervals = Array.isArray(w['intervals']) ? (w['intervals'] as Rec[]) : [];
  const first = intervals[0] || {};
  switch (newType) {
    case 'text': return { text: deltaToText(w['text']), align: 'center' };
    case 'document': return { text: deltaToText(w['text']) };
    case 'timer': return { durationMs: num(first['milliseconds'], 300000), label: str(first['title']) === 'Timer' ? '' : str(first['title']) };
    case 'visual-timer': return { durationMs: num(first['milliseconds'], num(first['minutes'], 5) * 60000), label: str(first['title']) };
    case 'poll': return { question: str(w['question']), options: Array.isArray(w['options']) ? (w['options'] as unknown[]).map(String) : ['', ''], votes: {}, showResults: true };
    case 'name-picker': return Array.isArray(w['names']) ? { names: (w['names'] as unknown[]).map(String) } : {};
    case 'group-maker': return Array.isArray(w['names']) ? { names: (w['names'] as unknown[]).map(String) } : {};
    case 'traffic-light': {
      const out: Rec = { light: ['red', 'yellow', 'green'].includes(str(w['lightColor'])) ? str(w['lightColor']) : 'off' };
      if (w['descriptionRed']) out['labelRed'] = str(w['descriptionRed']);
      if (w['descriptionYellow']) out['labelYellow'] = str(w['descriptionYellow']);
      if (w['descriptionGreen']) out['labelGreen'] = str(w['descriptionGreen']);
      return out;
    }
    case 'scoreboard': return { teams: [{ name: str(w['homeTeam'], 'Team 1'), score: num(w['homeAwayScoreHome'], 0) }, { name: str(w['awayTeam'], 'Team 2'), score: num(w['homeAwayScoreAway'], 0) }] };
    case 'classroom-jobs': return { ...(Array.isArray(w['jobs']) ? { jobs: (w['jobs'] as unknown[]).map(String) } : {}), ...(Array.isArray(w['students']) ? { names: (w['students'] as unknown[]).map(String) } : {}), rotation: num(w['rotation'], 0) };
    case 'journal': return Array.isArray(w['topics']) ? { prompts: (w['topics'] as Rec[]).map((t) => str(t['prompt'])).filter(Boolean), index: num(w['index'], 0) } : {};
    case 'class-list': return { title: str(w['title'], 'Who has finished?'), ...(Array.isArray(w['students']) ? { names: (w['students'] as unknown[]).map(String) } : {}) };
    case 'video': case 'embed': case 'qr-code': return w['url'] ? { url: str(w['url']) } : {};
    case 'link': return { ...(w['url'] ? { url: str(w['url']) } : {}), ...(w['title'] ? { title: str(w['title']) } : {}) };
    case 'pixel-art': return { ...(Array.isArray(w['grid']) ? { grid: w['grid'] } : {}), ...(w['size'] ? { size: w['size'] } : {}), ...(w['palette'] ? { palette: w['palette'] } : {}) };
    case 'background': return /^#[0-9a-f]{6}$/i.test(str(w['background'])) ? { colour: str(w['background']) } : {};
    default: return {};
  }
}

export interface LegacyImportOptions { now?: string; newId?: () => string }

/** The old app's export (or a zip of its data folder). */
export async function importLegacyZip(store: Store, bytes: Uint8Array, opts: LegacyImportOptions = {}): Promise<LegacyReport> {
  let files: Record<string, Uint8Array>;
  try { files = unzipSync(bytes); } catch { throw new ValidationError('This file isn\'t a backup from the old Classroom Stack (it isn\'t a zip file).'); }
  return importLegacyFiles(store, files, opts);
}

/** The old app's data from its files by path: the export's data/ folder, or the data folder itself. */
export async function importLegacyFiles(store: Store, filesIn: Record<string, Uint8Array>, opts: LegacyImportOptions = {}): Promise<LegacyReport> {
  const now = opts.now ?? new Date().toISOString();
  const newId = opts.newId ?? (() => globalThis.crypto.randomUUID());
  // where decks.json is: data/ in the old export, the folder's own name in a zipped or chosen data folder
  const decksKey = Object.keys(filesIn).filter((k) => /(^|\/)decks\.json$/.test(k) && !k.startsWith('templates/')).sort((a, b) => a.length - b.length)[0];
  if (!decksKey) throw new ValidationError('This isn\'t a backup from the old Classroom Stack (no decks inside).');
  const root = decksKey.slice(0, -'decks.json'.length);
  const files: Record<string, Uint8Array> = {};
  for (const [k, v] of Object.entries(filesIn)) if (k.startsWith(root)) files['data/' + k.slice(root.length)] = v;
  const json = (name: string): unknown => {
    const f = files[`data/${name}.json`];
    if (!f) return undefined;
    try { return JSON.parse(strFromU8(f)); } catch { throw new ValidationError(`The old backup's ${name} file is damaged.`); }
  };
  const decksIn = json('decks');

  const report: LegacyReport = { imported: {}, skipped: {}, alreadyHere: 0, trashedSkipped: 0, fromTemplates: [] };
  const bump = (m: Record<string, number>, k: string) => { m[k] = (m[k] || 0) + 1; };
  const live = (r: Rec) => { if (r['trashed']) { report.trashedSkipped++; return false; } return true; };

  const folders = values(json('folders')).filter(live);
  const decks = values(decksIn).filter(live);
  const screens = values(json('stacks')).filter(live);
  const widgets = values(json('widgets')).filter((w) => !w['trashed']);
  const materials = values(json('materials')).filter((m) => !m['trashed']);
  const events = values(json('calendar-events'));
  const savedWidgets = values(json('widget-library')).filter((w) => !w['trashed']);
  const carousels = values(json('carousels'));
  const deckIds = new Set(decks.map((d) => String(d['id'])));
  const screenIds = new Set(screens.filter((s) => deckIds.has(String(s['stackDeckId']))).map((s) => String(s['id'])));
  const folderIds = new Set(folders.map((f) => String(f['id'])));
  const materialById = new Map(materials.map((m) => [String(m['id']), m]));
  const meta = (r: Rec) => ({ createdAt: iso(r['created'], now), updatedAt: iso(r['updated'], now), version: 1, trashedAt: null });
  // A Background widget's colour becomes its screen's background (or its stack's, on every screen).
  const colourOn = new Map<string, string>();
  for (const w of widgets) {
    const hex = str(w['background']);
    if (w['type'] === 'WIDGET_BACKGROUND_V1' && /^#[0-9a-f]{6}$/i.test(hex)) colourOn.set(w['stackId'] && screenIds.has(String(w['stackId'])) ? String(w['stackId']) : String(w['stackDeckId']), hex);
  }
  const background = (id: string) => (colourOn.has(id) ? { kind: 'colour', value: colourOn.get(id)! } : null);

  await store.transaction(async (tx) => {
    const put = async (coll: CollectionName, doc: Rec) => {
      if (await tx.get(coll, String(doc['id']))) { report.alreadyHere++; return false; }
      await tx.put(coll, doc as unknown as AnyDoc as never);
      bump(report.imported, coll);
      return true;
    };

    // The owner's own files, into the Library (pictures, wallpapers, PDFs, sounds, gallery photos).
    const fileByPath = new Map<string, string>();
    const galleries = new Set<string>();
    for (const [key, bytesIn] of Object.entries(files).sort(([a], [b]) => a.localeCompare(b))) {
      const rel = key.slice('data/'.length);
      if (!OWN_DIRS.has(rel.split('/')[0]!) || key.endsWith('/')) continue;
      const mime = MIME[rel.slice(rel.lastIndexOf('.')).toLowerCase()];
      const folder = mime ? libraryFolder(rel, mime) : null;
      if (!mime || !folder) continue;
      const fileId = pathId(rel);
      fileByPath.set(rel, fileId);
      if (folder.startsWith('/Pictures/')) galleries.add(folder);
      if (!(await tx.get('files', fileId))) await tx.blobs.put('file-' + fileId, bytesIn);
      await put('files', { id: fileId, createdAt: now, updatedAt: now, version: 1, trashedAt: null, name: rel.split('/').pop() || 'file', mime, size: bytesIn.length, source: 'stored', blobKey: 'file-' + fileId, rootId: null, path: null, folder, url: null, tags: [], favourite: false, lastUsedAt: null });
    }
    /** An image's own file: its file id, 'missing' if it was the owner's but isn't in the backup, or undefined. */
    const ownPicture = (w: Rec): string | undefined => {
      const path = str(materialById.get(String(w['materialId']))?.['uploadPath']);
      if (fileByPath.has(path)) return fileByPath.get(path);
      return path.startsWith('uploads/') && !path.startsWith('uploads/teams/') ? 'missing' : undefined;
    };
    /** An old widget's new type and data, or the reason it's left out. */
    const convert = (w: Rec): { type: string; data: Rec } | { skip: string } => {
      const oldType = str(w['type']);
      if (SKIP[oldType]) return { skip: SKIP[oldType]! };
      const type = LEGACY_TYPES[oldType];
      if (!type) return { skip: LEFT_OUT.unknown };
      if (type === 'sticker' && w['stickerId']) return { skip: LEFT_OUT.stickers };
      if (type === 'image') {
        const fileId = ownPicture(w);
        if (fileId === 'missing') return { skip: LEFT_OUT.missingPictures };
        return fileId ? { type, data: { fileId, fit: w['fit'] === 'cover' ? 'cover' : 'contain' } } : { skip: LEFT_OUT.templatePictures };
      }
      if (type === 'gallery') return { type, data: galleries.size === 1 ? { folder: [...galleries][0] } : {} };
      return { type, data: convertData(type, w) };
    };

    for (const [i, f] of folders.entries()) {
      await put('classes', {
        id: String(f['id']), ...meta(f), title: str(f['title'], 'Class').trim() || 'Class',
        colour: /^#[0-9a-f]{6}$/i.test(str(f['color'])) ? str(f['color']) : CLASS_COLOURS[i % CLASS_COLOURS.length],
        order: num(f['order'], i), notes: str(f['notes']), unitNotes: (f['unitNotes'] && typeof f['unitNotes'] === 'object') ? f['unitNotes'] : {},
      });
    }
    // What each widget becomes, worked out first: a stack that started as another website's template and
    // has nothing of the owner's left on it isn't worth bringing over empty.
    const converted = widgets.filter((w) => deckIds.has(String(w['stackDeckId']))).map((w) => ({ w, c: convert(w) }));
    const withContent = new Set(converted.filter(({ c }) => !('skip' in c)).map(({ w }) => String(w['stackDeckId'])));
    const dropped = new Set<string>();
    for (const [i, d] of decks.entries()) {
      if (d['legacyUserId'] || d['legacyWorkspaceId'] || d['migrated']) {
        if (!withContent.has(String(d['id']))) { dropped.add(String(d['id'])); bump(report.skipped, LEFT_OUT.emptyStacks); continue; }
        report.fromTemplates.push(str(d['title'], 'Untitled stack'));
      }
      await put('stacks', {
        id: String(d['id']), ...meta(d), classId: folderIds.has(String(d['folderId'])) ? String(d['folderId']) : null,
        title: str(d['title']).trim() || 'Untitled stack', unit: d['unit'] ? str(d['unit']) : null, order: num(d['order'], i),
        notes: str(d['notes']), pinned: !!d['pinned'], lastOpenedAt: d['opened'] ? iso(d['opened'], now) : null, background: background(String(d['id'])),
      });
    }
    for (const [i, s] of screens.entries()) {
      if (!deckIds.has(String(s['stackDeckId'])) || dropped.has(String(s['stackDeckId']))) continue;
      // backgrounds picked from the other website's set (any "…BackgroundId", or a background picture) can't come along
      const pickedBackground = Object.keys(s).some((k) => /backgroundid$/i.test(k) && s[k]) || s['materialId'];
      if (!colourOn.has(String(s['id'])) && pickedBackground) bump(report.skipped, LEFT_OUT.backgrounds);
      await put('screens', { id: String(s['id']), ...meta(s), stackId: String(s['stackDeckId']), title: str(s['title']).trim() || `Screen ${i + 1}`, order: num(s['order'], i), background: background(String(s['id'])), notes: str(s['description']) });
    }

    for (const { w, c } of converted) {
      const deckId = String(w['stackDeckId']);
      if ('skip' in c) { bump(report.skipped, c.skip); continue; }
      const screenId = w['stackId'] && screenIds.has(String(w['stackId'])) ? String(w['stackId']) : null;
      await put('widgets', {
        id: String(w['id']), ...meta(w), stackId: deckId, screenId, type: c.type,
        x: Math.round(num(w['x'], 40)), y: Math.round(num(w['y'], 40)), w: Math.max(40, Math.round(num(w['width'], 240))), h: Math.max(40, Math.round(num(w['height'], 160))),
        z: Math.round(num(w['z'], 0)), rotation: Math.max(-360, Math.min(360, num(w['rotation'], 0))), locked: !!w['isLocked'], title: null, data: c.data,
      });
    }

    // Widgets the owner saved to use again (the old "widget library") become Saved widgets.
    const named: Record<string, number> = {};
    for (const w of savedWidgets) {
      const c = convert(w);
      if ('skip' in c) { bump(report.skipped, c.skip); continue; }
      named[c.type] = (named[c.type] || 0) + 1;
      await put('savedWidgets', {
        id: String(w['id']), ...meta(w), name: (str(w['title']).trim() || `${typeName(c.type)} ${named[c.type]}`).slice(0, 120), type: c.type,
        w: Math.max(40, Math.round(num(w['width'], 240))), h: Math.max(40, Math.round(num(w['height'], 160))), title: null, data: c.data,
      });
    }
    // Background slideshows showed pictures from the other website's set.
    for (const c of carousels) if (Array.isArray(c['images']) && c['images'].length) bump(report.skipped, LEFT_OUT.slideshows);

    const lists = materials.filter((m) => str(m['dataType'] || m['type']) === 'MATERIAL_STUDENT_LIST_V1');
    const titleToClass = new Map(folders.map((f) => [str(f['title']).trim().toLowerCase(), String(f['id'])]));
    for (const l of lists) {
      const students = values(l['students']).map((p) => ({ id: str(p['id']) || newId(), name: str(p['name']).trim().slice(0, 80), group: null, hidden: false })).filter((p) => p.name).slice(0, 500);
      await put('classLists', { id: String(l['id']), ...meta(l), title: str(l['title'], 'Class list').trim() || 'Class list', classId: titleToClass.get(str(l['title']).trim().toLowerCase()) ?? null, students });
    }
    for (const e of events) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(str(e['date'])) || !str(e['title']).trim()) continue;
      await put('events', { id: str(e['id']) || newId(), createdAt: now, updatedAt: now, version: 1, trashedAt: null, title: str(e['title']).trim(), date: str(e['date']), time: null, classId: null, notes: str(e['description']) });
    }
  });
  return report;
}
