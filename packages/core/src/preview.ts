// Card previews: a stack's (or template's) first screen as plain boxes with a few words, cheap
// enough to draw dozens of them on the home page without loading any widget.
import type { Background, TemplatePayload } from './schemas.ts';
import { textOfData } from './search.ts';

export interface PreviewWidget { type: string; x: number; y: number; w: number; h: number; z: number; text: string }
export interface Preview { background: Background | null; widgets: PreviewWidget[] }

export const previewWidget = (w: { type: string; x: number; y: number; w: number; h: number; z: number; data: unknown }): PreviewWidget =>
  ({ type: w.type, x: w.x, y: w.y, w: w.w, h: w.h, z: w.z, text: textOfData(w.data, 80) });

export function previewOfTemplate(t: TemplatePayload): Preview {
  const first = t.screens[0];
  const widgets = [...(first ? first.widgets : []), ...t.stackWidgets].map(previewWidget).sort((a, b) => a.z - b.z);
  return { background: first?.background ?? t.stack.background ?? null, widgets };
}
