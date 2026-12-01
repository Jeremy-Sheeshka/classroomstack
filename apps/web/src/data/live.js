// Live queries: a ref that re-runs its query whenever the collections it reads from change.
import { ref, watch, onUnmounted, getCurrentInstance } from 'vue';
import { store } from './repo.js';

/**
 * useLive(() => repo.stacks.list(), ['stacks'])
 * useLive(() => repo.screens.list(id.value), ['screens'], () => id.value)   // re-runs when id changes
 */
export function useLive(query, collections, source) {
  const value = ref(undefined);
  const loading = ref(true);
  let seq = 0;
  let timer = null;

  async function run() {
    const mine = ++seq;
    try {
      const v = await query();
      if (mine === seq) value.value = v;
    } catch (e) {
      console.error('[classroomstack] live query failed', e);
    } finally {
      if (mine === seq) loading.value = false;
    }
  }
  const schedule = () => { clearTimeout(timer); timer = setTimeout(run, 16); };
  const off = store.subscribe((e) => { if (!collections || collections.includes(e.coll)) schedule(); });
  if (source) watch(source, run);
  run();
  if (getCurrentInstance()) onUnmounted(() => { off(); clearTimeout(timer); });
  return { value, loading, refresh: run, stop: off };
}
