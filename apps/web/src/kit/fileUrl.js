// A displayable URL for a file in the Library (picture, sound, PDF...), stored in the app or in a
// linked folder. Cached per file, freed when unused. A linked file whose folder needs reconnecting
// reports that instead (useFile().reconnect), so the widget can offer the button.
import { ref, watch, onUnmounted } from 'vue';
import { repo } from '../data/repo.js';
import { fileBytes } from '../data/library.js';

const cache = new Map(); // fileId -> { url, users }

async function acquire(id) {
  const hit = cache.get(id);
  if (hit) { hit.users++; return hit.url; }
  const f = await repo.files.get(id);
  if (!f) return null;
  if (f.source === 'link') return f.url;
  const bytes = await fileBytes(f);
  if (!bytes) return null;
  const url = URL.createObjectURL(new Blob([bytes], { type: f.mime }));
  cache.set(id, { url, users: 1 });
  return url;
}
function release(id) {
  const hit = cache.get(id);
  if (!hit) return;
  if (--hit.users <= 0) { URL.revokeObjectURL(hit.url); cache.delete(id); }
}

/** { url, reconnect: the linked folder's id when the browser needs permission again, missing } */
export function useFile(idSource) {
  const url = ref(null);
  const reconnect = ref(null);
  const missing = ref(false);
  let current = null;
  async function load(id) {
    if (current) { release(current); current = null; }
    url.value = null; reconnect.value = null; missing.value = false;
    if (!id) return;
    current = id;
    try {
      const u = await acquire(id);
      if (current !== id) return;
      url.value = u;
      missing.value = !u;
    } catch (e) {
      if (current !== id) return;
      if (e.name === 'ReconnectNeeded') reconnect.value = e.rootId; else missing.value = true;
    }
  }
  watch(idSource, load, { immediate: true });
  onUnmounted(() => { if (current) release(current); });
  return { url, reconnect, missing, retry: () => load(typeof idSource === 'function' ? idSource() : idSource.value) };
}

export function useFileUrl(idSource) {
  return useFile(idSource).url;
}
