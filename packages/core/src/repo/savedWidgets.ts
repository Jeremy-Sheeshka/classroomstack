// Saved widgets: a widget set up once (a checklist of routines, a quiz board of questions, a timer
// with its intervals) kept by name, to add again on any screen of any stack. Adding one back goes
// through the board like any other tool (widgets.add with the saved type, size, title and data).
import { NotFoundError } from '../errors.ts';
import { plain } from '../json.ts';
import type { SavedWidgetDoc } from '../schemas.ts';
import type { Ctx } from './context.ts';

export function savedWidgetsRepo(ctx: Ctx) {
  const { store } = ctx;

  async function save(widgetId: string, name: string): Promise<SavedWidgetDoc> {
    const w = await store.get('widgets', widgetId);
    if (!w) throw new NotFoundError(`widget ${widgetId} not found`);
    return store.insert('savedWidgets', {
      ...ctx.meta(),
      name: name.trim().slice(0, 120) || w.title || w.type,
      type: w.type,
      w: w.w,
      h: w.h,
      title: w.title,
      data: plain(w.data),
    });
  }

  async function list(): Promise<SavedWidgetDoc[]> {
    return (await store.list('savedWidgets')).sort((a, b) => a.name.localeCompare(b.name, 'en-CA', { numeric: true }));
  }

  const get = (id: string) => store.get('savedWidgets', id);
  const rename = (id: string, name: string) => store.patch('savedWidgets', id, { name: name.trim().slice(0, 120) });
  const remove = (id: string) => store.remove('savedWidgets', id);

  return { save, list, get, rename, remove };
}
