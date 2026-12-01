// Drag-and-drop pieces for manipulatives (base-ten blocks, money, letter tiles): drag a copy out of a
// tray, move pieces around, drop one on the bin ([data-trash]) to remove it. Positions are in the
// FitStage's design units and saved with the widget; undo steps back through recent changes.
import { ref } from 'vue';

let nextId = Date.now();
const newId = () => 'p' + (nextId++).toString(36);

/**
 * @param s        widget state (from useWidgetState) holding the pieces array at s[key]
 * @param stage    ref to a FitStage (for toLocal)
 * @param opts.size(kind) -> { w, h } in design units
 * @param opts.place(piece) -> piece   optional snapping or tidying after a drop
 * @param opts.onTap(kind)             a tray item tapped without dragging (add it somewhere sensible)
 * @param opts.onDouble(piece)         a piece double-tapped (break it apart, flip it...)
 */
export function usePieces(s, stage, { key = 'pieces', size, place = (p) => p, limit = 400, onTap = null, onDouble = null } = {}) {
  const drag = ref(null); // { kind, x, y, id?, dx, dy }
  const undoStack = [];
  const remember = () => { undoStack.push(JSON.stringify(s[key])); if (undoStack.length > 50) undoStack.shift(); };
  const canUndo = ref(false);
  const lastTap = { id: null, at: 0 };

  function begin(ev, info) {
    if (ev.button > 0) return;
    ev.preventDefault();
    ev.stopPropagation(); // the board must not move the whole widget
    const p = stage.value.toLocal(ev);
    drag.value = { ...info, x: p.x - info.dx, y: p.y - info.dy, startX: p.x, startY: p.y, moved: false };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', cancel);
  }
  /** Start dragging a new piece out of the tray (grabbed by its middle). */
  function fromTray(ev, kind) {
    if (s[key].length >= limit) return;
    const { w, h } = size(kind);
    begin(ev, { kind, dx: w / 2, dy: h / 2 });
  }
  /** Start moving a piece already on the mat. */
  function pick(ev, piece) {
    const p = stage.value.toLocal(ev);
    begin(ev, { kind: piece.kind, id: piece.id, dx: p.x - piece.x, dy: p.y - piece.y });
  }
  function move(ev) {
    if (!drag.value) return;
    const p = stage.value.toLocal(ev);
    const moved = drag.value.moved || Math.hypot(p.x - drag.value.startX, p.y - drag.value.startY) > 6;
    drag.value = { ...drag.value, x: p.x - drag.value.dx, y: p.y - drag.value.dy, moved };
  }
  function stopListening() {
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', end);
    window.removeEventListener('pointercancel', cancel);
  }
  function cancel() { stopListening(); drag.value = null; }
  function end(ev) {
    stopListening();
    const d = drag.value;
    drag.value = null;
    if (!d) return;
    if (!d.moved) { // a tap, not a drag
      if (!d.id) { if (onTap) onTap(d.kind); return; }
      const now = Date.now();
      if (onDouble && lastTap.id === d.id && now - lastTap.at < 400) { lastTap.id = null; onDouble(s[key].find((p) => p.id === d.id)); return; }
      lastTap.id = d.id; lastTap.at = now;
      return;
    }
    const over = document.elementFromPoint(ev.clientX, ev.clientY);
    const trash = over && over.closest('[data-trash]');
    if (trash) { if (d.id) { remember(); s[key] = s[key].filter((p) => p.id !== d.id); canUndo.value = true; } return; }
    const before = d.id ? s[key].find((p) => p.id === d.id) : null; // keep a moved piece's other details (its turn, say)
    const piece = place({ ...(before || {}), id: d.id || newId(), kind: d.kind, x: Math.round(d.x), y: Math.round(d.y) });
    if (!piece) return; // dropped somewhere it can't go
    remember();
    s[key] = d.id ? s[key].map((p) => (p.id === d.id ? piece : p)) : [...s[key], piece];
    canUndo.value = true;
  }

  /** Replace the pieces in one step (regrouping, clearing), so it can be undone. */
  function set(pieces) { remember(); s[key] = pieces; canUndo.value = true; }
  function add(kind, x, y) { return { id: newId(), kind, x: Math.round(x), y: Math.round(y) }; }
  function undo() {
    const prev = undoStack.pop();
    if (prev !== undefined) s[key] = JSON.parse(prev);
    canUndo.value = undoStack.length > 0;
  }
  return { drag, fromTray, pick, set, add, undo, canUndo };
}
