// The class list for the stack a widget sits on (via the stack's class), kept live.
import { computed, reactive } from 'vue';
import { repo } from '../data/repo.js';
import { useLive } from '../data/live.js';

async function listFor(classId) {
  const lists = await repo.classLists.list();
  return lists.find((l) => (l.classId || null) === (classId || null)) || null;
}

export function useClassList(props) {
  const live = useLive(async () => {
    const w = props.widget;
    const stack = w ? await repo.stacks.get(w.stackId) : null;
    const classId = stack ? stack.classId : null;
    const cls = classId ? await repo.classes.get(classId) : null;
    return { classId, className: cls ? cls.title : null, list: await listFor(classId) };
  }, ['stacks', 'classLists', 'classes']);
  const info = computed(() => live.value.value || { classId: null, className: null, list: null });
  const all = computed(() => (info.value.list ? info.value.list.students : []));
  const present = computed(() => all.value.filter((s) => !s.hidden));
  return { info, all, present, loading: live.loading };
}

// One editor for every place that edits a class list (board, widgets, settings).
export const classListEditor = reactive({ open: false, classId: null, className: '' });
export function openClassListEditor(classId, className) {
  classListEditor.classId = classId || null;
  classListEditor.className = className || '';
  classListEditor.open = true;
}
export { listFor };
