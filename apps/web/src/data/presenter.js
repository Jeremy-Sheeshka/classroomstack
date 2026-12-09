// Presenter view: the board on the projector in a window of its own, steered from this one. The
// projector window follows the stack and screen shown here, can be blacked out, and shows every
// change to the widgets (they share the same saved data; see the change channel in repo.js).
import { reactive } from 'vue';

const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel('classroomstack-present') : null;
export const presenter = reactive({ open: false, blank: false, shade: null, spot: null, ink: null });
let win = null;

/** This window is a projector window: ?projector=<stackId>&screen=<screenId>. */
export function projectorParams() {
  const p = new URLSearchParams(location.search);
  return p.get('projector') ? { stackId: p.get('projector'), screenId: p.get('screen') || '' } : null;
}
export const isProjector = !!(typeof location !== 'undefined' && projectorParams());

export function openProjector(stackId, screenId) {
  const url = `${location.pathname}?projector=${encodeURIComponent(stackId)}&screen=${encodeURIComponent(screenId || '')}`;
  win = window.open(url, 'classroomstack-projector', 'popup,width=1280,height=720');
  presenter.open = !!win;
  presenter.blank = false;
  if (win) watchClosed();
}
function watchClosed() {
  const timer = setInterval(() => { if (!win || win.closed) { clearInterval(timer); presenter.open = false; win = null; } }, 1000);
}
const send = (msg) => { if (channel && presenter.open) channel.postMessage(msg); };
export const showOnProjector = (stackId, screenId) => send({ type: 'screen', stackId, screenId });
export function blackOut(on) { presenter.blank = on; send({ type: 'blank', on }); }
/** The screen shade (null: none; 0..1: its top edge) on the projector too. */
export const shadeOnProjector = (at) => send({ type: 'shade', at });
/** The spotlight (null: none; { x, y, r }) on the projector too. */
export const spotOnProjector = (at) => send({ type: 'spot', at });
/** The ink drawn on the board itself (not on a PDF page, which saves with the PDF), on the projector too. */
export const inkOnProjector = (strokes) => send({ type: 'ink', strokes });
export function closeProjector() { send({ type: 'close' }); if (win && !win.closed) win.close(); presenter.open = false; win = null; }

/** In the projector window: what the controlling window asks for. */
export function onPresenterMessage(fn) {
  if (!channel) return () => {};
  const h = (m) => fn(m.data);
  channel.addEventListener('message', h);
  return () => channel.removeEventListener('message', h);
}
