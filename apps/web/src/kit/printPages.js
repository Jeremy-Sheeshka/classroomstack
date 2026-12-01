// A print window for the tools that print pictures and certificates: the app's own fonts, the paper,
// and the print dialog once every font and picture has loaded. Returns the window (tests read it).
// Something that takes a moment to make first opens the window straight away (browsers only allow it
// right after a click) with openPrintWindow(), then passes it in.
import { fontFaceCss } from '../fonts.js';

export const esc = (x) => String(x ?? '').replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);

export function openPrintWindow(waiting) {
  const win = window.open('', '_blank');
  if (win) win.document.write(`<!doctype html><meta charset="utf-8"><p style="font:16px system-ui,sans-serif;margin:40px">${esc(waiting)}</p>`);
  return win;
}

export function printPages({ title, size, css = '', body, win = window.open('', '_blank') }) {
  if (!win || win.closed) return null;
  win.document.open();
  win.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>${fontFaceCss()}@page{size:${size};margin:0}html,body{margin:0;padding:0}body{font-family:Inter,system-ui,sans-serif;color:#1d2530;-webkit-print-color-adjust:exact;print-color-adjust:exact}${css}</style></head><body>${body}</body></html>`);
  win.document.close();
  const fonts = win.document.fonts ? Promise.all(['400 12px Inter', "800 12px 'Plus Jakarta Sans'"].map((f) => win.document.fonts.load(f).catch(() => null))) : null;
  const pictures = [...win.document.images].map((img) => (img.complete ? null : new Promise((done) => { img.onload = done; img.onerror = done; })));
  Promise.all([fonts, ...pictures]).then(() => { win.focus(); win.print(); });
  return win;
}
