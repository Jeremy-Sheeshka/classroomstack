// Keep this browser’s target for the Library, even if another computer opens a different stack.
import { shallowRef } from 'vue';
import { createRepo, kindOf, parseLinkFile, parseRows } from '@classroomstack/core';
import { TOOL_BY_TYPE } from '@classroomstack/catalog';
import { repo } from './repo.js';
import { act, toast } from './status.js';
import { fileBytes } from './library.js';
import { t } from '../kit/i18n.js';

const LAST_SCREEN_KEY = 'classroomstack.last-screen';
function savedScreen() {
  try {
    const saved = JSON.parse(localStorage.getItem(LAST_SCREEN_KEY));
    if (typeof saved?.stackId === 'string' && typeof saved.screenId === 'string') return saved;
  } catch { /* storage may be unavailable */ }
  return null;
}
export const lastScreen = shallowRef(savedScreen());

export function rememberScreen(stackId, screenId) {
  if (lastScreen.value?.stackId === stackId && lastScreen.value.screenId === screenId) return;
  lastScreen.value = { stackId, screenId };
  try { localStorage.setItem(LAST_SCREEN_KEY, JSON.stringify(lastScreen.value)); } catch { /* still works within this visit */ }
}

export async function resolveTeachingScreen(saved, source = repo) {
  let stack = saved?.stackId ? await source.stacks.get(saved.stackId) : null;
  if (!stack || stack.trashedAt) {
    const recent = await source.stacks.recent(1);
    stack = recent[0];
  }
  if (!stack) return null;
  const screens = await source.screens.list(stack.id);
  const screenId = saved?.stackId === stack.id ? saved.screenId : stack.lastScreenId;
  const screen = screens.find((s) => s.id === screenId) || screens[0];
  return screen ? { stack, screen, isFirst: screen.id === screens[0].id } : null;
}

const isVideoLink = (url) => /^https?:\/\/([\w-]+\.)*(youtube\.com\/(watch\?|embed\/|shorts\/)|youtu\.be\/|vimeo\.com\/(video\/)?\d)/i.test(url || '');

/** A short name for a link in the Library: its site and path (www. dropped), e.g. "youtube.com/watch". */
export function linkName(url) {
  try {
    const u = new URL(url);
    return (u.hostname.replace(/^www\./, '') + (u.pathname.length > 1 ? decodeURI(u.pathname).replace(/\/$/, '') : '')).slice(0, 120);
  } catch { return String(url).slice(0, 120); }
}

/** The widget (type and data) that shows a file, or null if it can only be opened. */
export async function widgetFor(doc) {
  const kind = kindOf(doc);
  const title = doc.name.replace(/\.[^.]+$/, '');
  if (kind === 'image') return { type: 'image', data: { fileId: doc.id, alt: title } };
  if (kind === 'pdf') return { type: 'pdf', data: { fileId: doc.id } };
  if (kind === 'audio') return { type: 'music', data: { files: [doc.id], source: 'files' } };
  if (kind === 'video') return { type: 'video', data: { fileId: doc.id, url: '' } };
  // a YouTube or Vimeo link plays where it's shown, beside the sheet; any other website shows inside
  // the screen (the Website tool), with a way to open it in a tab of its own if the site won't allow that
  if (kind === 'link' && isVideoLink(doc.url)) return { type: 'video', data: { url: doc.url } };
  if (kind === 'link') return { type: 'embed', data: { url: doc.url } };
  if (/\.(url|webloc|desktop|gdoc|gslides|gsheet)$/i.test(doc.name)) {
    const url = parseLinkFile(doc.name, new TextDecoder().decode(await fileBytes(doc)));
    return url ? { type: 'link', data: { url, title } } : null;
  }
  if (/\.(txt|csv)$/i.test(doc.name)) { // a word or fact list becomes a deck of flashcards
    const rows = parseRows(new TextDecoder().decode(await fileBytes(doc)), doc.name);
    return { type: 'flashcards', data: { source: 'own', own: rows.map((r) => r.slice(0, 2).join(' | ')).join('\n') } };
  }
  return null;
}

/** Place the file on the screen named when the teacher clicked, then return that destination. */
export async function showOnScreen(doc, destination) {
  let w;
  try { w = await widgetFor(doc); } catch { w = null; }
  if (!w) { toast(t('library.cantShow')); return null; }
  const def = TOOL_BY_TYPE[w.type];
  const place = await act(t('library.show'), () => repo.store.transaction(async (tx) => {
    const board = createRepo(tx);
    const chosen = destination === undefined ? await resolveTeachingScreen(lastScreen.value, board) : destination;
    let target;
    if (chosen) {
      const stack = await board.stacks.get(chosen.stack.id);
      const screen = await tx.get('screens', chosen.screen.id);
      if (!stack || stack.trashedAt || !screen || screen.trashedAt || screen.stackId !== stack.id) return null;
      target = { stack, screen };
    } else {
      target = await board.stacks.create({ title: t('library.newStack'), firstScreenTitle: t('stack.screenNumber', { n: 1 }) });
    }
    await board.widgets.add({ stackId: target.stack.id, screenId: target.screen.id, type: w.type, w: def.w, h: def.h, data: w.data });
    return target;
  }));
  if (place) toast(t('library.shown', { name: place.stack.title, screen: place.screen.title }), { kind: 'success' });
  else if (place === null) toast(t('library.screenGone'));
  return place;
}
