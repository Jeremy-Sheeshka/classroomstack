// App-wide dialogs any view can open: Quick find, Recently deleted, the keyboard shortcuts sheet, and
// the file picker.
import { reactive } from 'vue';

// boardLocked: a Lock screen on the open board is on, so the app's menus and shortcuts stop answering too
export const ui = reactive({ find: false, deleted: false, shortcuts: false, picker: null, shareId: null, boardLocked: false });

function openPicker(request) {
  if (ui.picker) ui.picker.resolve(null);
  return new Promise((resolve) => { ui.picker = { ...request, resolve }; });
}

/**
 * Ask the teacher to choose a file (from the Library or this computer). Resolves to the file, or null.
 * `exts` narrows the kinds further, e.g. { kinds: ['document'], exts: ['txt', 'csv'] }.
 */
export function pickFile({ kinds = null, exts = null, title = '', folder = '/', camera = false } = {}) {
  return openPicker({ kinds, exts, title, folder, camera, multiple: false, max: 1 });
}

/** Several files at once (Memory match pictures). Resolves to an array of files, or null if cancelled. */
export function pickFiles({ kinds = null, exts = null, title = '', folder = '/', max = 24 } = {}) {
  return openPicker({ kinds, exts, title, folder, multiple: true, max });
}
