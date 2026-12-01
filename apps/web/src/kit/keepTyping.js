// v-keep-typing, for a text field bound one way (:value, saved on change or blur). Vue puts the bound
// value back into such a field whenever its component redraws, so what's being typed is lost if anything
// redraws first: a change from the projector window or another computer, a clock tick, a group just
// added. While the field has focus and there's typing not yet saved, this keeps it (and the caret).
//   <textarea :value="student.notes" v-keep-typing @blur="save"></textarea>
// A field that saves as it's typed in (@input, v-model) redraws in the middle of each keystroke, between
// its own handler and this one; so this listens first (capture), and takes what's in the field just
// before any redraw as what's being typed. Otherwise each letter after the first would be undone.

function caret(el) {
  try { return [el.selectionStart, el.selectionEnd]; } catch { return null; } // number and time fields have none
}

export const vKeepTyping = {
  created(el) {
    el._typing = null;
    el.addEventListener('input', () => { el._typing = el.value; }, true);
    // after the field's own change or blur handler has saved what was typed
    const saved = () => { el._typing = null; };
    el.addEventListener('change', saved);
    el.addEventListener('blur', saved);
  },
  beforeUpdate(el) {
    if (el._typing != null) el._typing = el.value;
    el._caret = el._typing != null ? caret(el) : null;
  },
  updated(el) {
    const typed = el._typing;
    if (typed == null || el.value === typed || el.ownerDocument.activeElement !== el) return;
    el.value = typed;
    if (el._caret && el._caret[0] != null) try { el.setSelectionRange(el._caret[0], el._caret[1]); } catch { /* no caret here */ }
  },
};
