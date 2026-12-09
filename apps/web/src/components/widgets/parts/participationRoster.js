// Who a participation tracker lists: the names on a class list, or numbered seats. Shared by the teacher's
// view at the desk and the done list on the board, so both list the same people.
import { computed, onMounted, onUnmounted, watch } from 'vue';
import { useClassList } from '../../../kit/classList.js';
import { savedClassLists } from '../../../data/repo.js';
import { useLive } from '../../../data/live.js';
import { t } from '../../../kit/i18n.js';

// Version 2 added the done list. A tracker that was already keeping turns stays on them; one that had its daily
// tasks open shows the done list; any other follows the class (below).
export const PARTICIPATION_VERSION = {
  version: 2,
  migrate: {
    2: (d) => ({
      ...d,
      view: d.view ?? (d.dailyTasksOpen ? 'list' : Object.keys(d.counts || {}).length || Object.keys(d.history || {}).length ? 'turns' : ''),
    }),
  },
};

export const seatsFor = (n) => Array.from({ length: n }, (_, i) => ({ id: 'seat:' + (i + 1), name: t('widgets.participation.seat', { n: i + 1 }) }));

/** `s` is the tracker's state, with rosterMode, listId, seatCount and view. With `readOnly` (the board) it only
 *  reads them: the desk is the one that saves them. */
export function useParticipationRoster(props, s, { readOnly = false } = {}) {
  const roster = useClassList(props);
  const namesMode = computed(() => s.rosterMode === 'names' || (s.rosterMode === 'auto' && !!roster.all.value.length));
  const lists = useLive(() => (namesMode.value ? savedClassLists() : []), ['classLists']);
  function refreshLists() { if (namesMode.value) lists.refresh(); }
  onMounted(() => window.addEventListener('focus', refreshLists));
  onUnmounted(() => window.removeEventListener('focus', refreshLists));
  const choices = computed(() => (lists.value.value || []).filter((list) => list.id !== roster.info.value.list?.id && list.students.length));
  // With no class list of its own and one saved list, that list is the class.
  const onlyList = computed(() => (!roster.all.value.length && choices.value.length === 1 ? choices.value[0].id : ''));
  watch([namesMode, roster.loading], async ([usingNames, loadingRoster]) => {
    if (!usingNames || loadingRoster) return;
    await lists.refresh();
    if (!readOnly && namesMode.value && !s.listId && onlyList.value) s.listId = onlyList.value;
  });
  const listId = computed(() => s.listId || (namesMode.value ? onlyList.value : ''));
  const named = computed(() => {
    if (!listId.value || listId.value === roster.info.value.list?.id) return roster.all.value;
    return choices.value.find((list) => list.id === listId.value)?.students || [];
  });
  const seatCount = computed(() => Math.max(1, Math.min(100, Math.round(s.seatCount))));
  const students = computed(() => (namesMode.value ? named.value.filter((p) => !p.hidden) : seatsFor(seatCount.value)));
  // Until the teacher picks a view, a class with names opens on the done list, and numbered seats on turns.
  const view = computed(() => s.view || (namesMode.value ? 'list' : 'turns'));
  return { roster, namesMode, choices, named, seatCount, students, view };
}
