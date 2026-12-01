// Put a Library file on a screen: the right widget for its kind, on the stack opened most recently
// (or a new one), so "Show on screen" is one tap.
import { kindOf, parseLinkFile, parseRows } from '@classroomstack/core';
import { TOOL_BY_TYPE } from '@classroomstack/catalog';
import { repo } from './repo.js';
import { act, toast } from './status.js';
import { fileBytes } from './library.js';
import { t } from '../kit/i18n.js';

/** The widget (type and data) that shows a file, or null if it can only be opened. */
export async function widgetFor(doc) {
  const kind = kindOf(doc);
  const title = doc.name.replace(/\.[^.]+$/, '');
  if (kind === 'image') return { type: 'image', data: { fileId: doc.id, alt: title } };
  if (kind === 'pdf') return { type: 'pdf', data: { fileId: doc.id } };
  if (kind === 'audio') return { type: 'music', data: { files: [doc.id], source: 'files' } };
  if (kind === 'video') return { type: 'video', data: { fileId: doc.id, url: '' } };
  if (kind === 'link') return { type: 'link', data: { url: doc.url, title } };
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

/** Add the file to the most recent stack's first screen; returns that stack's id, or null. */
export async function showOnScreen(doc) {
  let w;
  try { w = await widgetFor(doc); } catch { w = null; }
  if (!w) { toast(t('library.cantShow')); return null; }
  const def = TOOL_BY_TYPE[w.type];
  const stackId = await act(t('library.show'), async () => {
    let [stack] = await repo.stacks.recent(1);
    let screenId;
    if (!stack) {
      const made = await repo.stacks.create({ title: t('library.newStack') });
      stack = made.stack;
      screenId = made.screen.id;
    } else {
      screenId = (await repo.screens.list(stack.id))[0].id;
    }
    await repo.widgets.add({ stackId: stack.id, screenId, type: w.type, w: def.w, h: def.h, data: w.data });
    toast(t('library.shown', { name: stack.title }), { kind: 'success' });
    return stack.id;
  });
  return stackId || null;
}
