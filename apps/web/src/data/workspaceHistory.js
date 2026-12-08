// Native Back and Forward revisit teacher workspace pages. Search text and folder paths stay
// in this tab's memory. The browser entry holds only the section, IDs and its position.
import { onMounted, onUnmounted, shallowRef } from 'vue';
import { createLibraryBrowse } from './library.js';

const STATE = 'classroomStackPage';
const sections = new Set(['stacks', 'stack', 'materials', 'templates', 'settings']);
const home = () => ({ view: 'stacks', index: 0 });

export function useWorkspaceHistory(restore, enabled) {
  const current = shallowRef(home());
  const libraryVisit = shallowRef(null);
  const libraries = new Map();
  const native = window.history;

  function activate(page) {
    current.value = page;
    if (page.view === 'materials') {
      if (!libraries.has(page.index)) libraries.set(page.index, { index: page.index, browse: createLibraryBrowse() });
      libraryVisit.value = libraries.get(page.index);
    }
  }

  function write(page, push) {
    if (!enabled) return;
    const index = current.value.index + (push ? 1 : 0);
    const next = { ...page, index };
    if (push) {
      // The browser discards its forward branch on a fresh navigation. Forget those searches too.
      for (const position of libraries.keys()) if (position >= index) libraries.delete(position);
    }
    try {
      if (push && location.search) {
        const url = new URL(location.href);
        for (const param of ['reset', 'signin', 'team', 'google', 'share', 'add']) url.searchParams.delete(param);
        if (url.href !== location.href) { url.searchParams.set('workspace', ''); native.replaceState(native.state, '', url); }
      }
      native[push ? 'pushState' : 'replaceState']({ ...native.state, [STATE]: next }, '');
    } catch (error) {
      if (error.name !== 'SecurityError') throw error; // an embedded browser can restrict its own history
    }
    activate(next);
  }

  function visit(page) {
    const before = current.value;
    const changedPage = before.view !== page.view || before.stackId !== page.stackId || before.tab !== page.tab;
    if (changedPage || Object.keys(page).some((key) => page[key] !== before[key])) write(page, changedPage);
  }

  function revisit(state) {
    const saved = state?.[STATE];
    const valid = saved && sections.has(saved.view) && Number.isInteger(saved.index)
      && (saved.view !== 'stack' || typeof saved.stackId === 'string');
    const page = valid ? saved : home();
    activate(page);
    restore(page);
  }
  const onPop = (event) => revisit(event.state);
  // Leave browser Back/Forward and native text movement to the browser, even inside a widget
  // that normally uses the arrow keys. The default action still runs.
  function browserArrow(event) {
    if ((event.altKey || event.metaKey) && !event.ctrlKey && !event.shiftKey
        && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) event.stopPropagation();
  }
  onMounted(() => {
    if (!enabled) return;
    // Fresh launches and explicit reloads start at My stacks. A browser traversal can also
    // recreate the document after eviction from its back/forward cache.
    if (performance.getEntriesByType('navigation')[0]?.type === 'back_forward' && native.state?.[STATE]) {
      revisit(native.state);
    } else {
      const index = native.state?.[STATE]?.index;
      if (Number.isInteger(index)) current.value = { view: 'stacks', index };
      write({ view: 'stacks' }, false);
    }
    window.addEventListener('popstate', onPop);
    window.addEventListener('keydown', browserArrow, true);
  });
  onUnmounted(() => {
    window.removeEventListener('popstate', onPop);
    window.removeEventListener('keydown', browserArrow, true);
  });
  return { current, libraryVisit, visit, replace: (page) => write(page, false) };
}
