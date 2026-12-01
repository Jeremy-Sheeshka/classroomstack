// Dialogs: when one opens, focus moves into it (so Esc, Tab and screen readers work there), to its
// first field or, failing that, the dialog itself; when it closes, focus goes back where it was.
// Give the dialog card a ref and tabindex="-1", and pass the ref here. Works for dialogs shown with v-if,
// inside the component or on it (closing then unmounts it, which stops the watch before the ref clears).
import { watch, nextTick, onBeforeUnmount } from 'vue';

const FIELD = 'input:not([type="hidden"]):not([type="file"]):not([readonly]), textarea:not([readonly]), select';

export function useDialogFocus(card) {
  let returnTo = null;
  const giveBack = () => {
    if (returnTo && returnTo.isConnected) returnTo.focus();
    returnTo = null;
  };
  watch(card, (el, old) => {
    if (el && !old) {
      returnTo = document.activeElement;
      nextTick(() => { const first = el.querySelector(FIELD); (first || el).focus(); });
    } else if (!el && old) giveBack();
  }, { flush: 'post', immediate: true });
  onBeforeUnmount(() => { if (card.value) giveBack(); });
}
