<script setup>
// Browse the Library: linked folders and files kept in Classroom Stack, by folder, kind, favourites or
// search. Used by the Library page (show on screen, open, delete) and by the file picker that
// widgets open (choose one file of the kinds they can show).
import { ref, computed, watch, toRefs } from 'vue';
import { kindOf } from '@classroomstack/core';
import WidgetIcon from './WidgetIcon.vue';
import LibraryThumb from './LibraryThumb.vue';
import { repo } from '../data/repo.js';
import { act } from '../data/status.js';
import { useLive } from '../data/live.js';
import { library, createLibraryBrowse, reconnect, reindex, unlinkFolder, openFile } from '../data/library.js';
import { t, currentLocale } from '../kit/i18n.js';

const props = defineProps({
  kinds: { type: Array, default: null }, // only these kinds (the picker); null = everything
  exts: { type: Array, default: null }, // and only these extensions, e.g. ['txt', 'csv']
  selected: { type: Array, default: null }, // ids already chosen (the picker, choosing several)
  picking: { type: Boolean, default: false },
  browse: { type: Object, default: createLibraryBrowse },
});
const emit = defineEmits(['pick', 'show']);

const filesLive = useLive(() => repo.files.list(), ['files']);
const rootsLive = useLive(() => repo.files.roots(), ['linkedRoots']);
const files = computed(() => filesLive.value.value || []);
const roots = computed(() => rootsLive.value.value || []);

const { place, folder, query: q, kind, favourites: favs, limit } = toRefs(props.browse);
const browserEl = ref(null);
const returnFile = props.browse.fileId;
if (returnFile) watch(filesLive.loading, (loading) => {
  if (!loading && !browserEl.value?.contains(document.activeElement)) {
    browserEl.value?.querySelector(`[data-file-id="${CSS.escape(returnFile)}"]`)?.focus();
  }
}, { flush: 'post' });
watch([place, folder, q, kind, favs], () => { limit.value = 60; });
watch(place, () => { folder.value = '/'; });
watch([rootsLive.loading, roots], ([loading, list]) => {
  if (!loading && !['all', 'stored'].includes(place.value) && !list.some((root) => root.id === place.value)) place.value = 'all';
});

const extOf = (f) => (f.name.split('.').pop() || '').toLowerCase();
const allowed = (f) => (!props.kinds || props.kinds.includes(kindOf(f))) && (!props.exts || props.exts.includes(extOf(f)));
const inPlace = computed(() => files.value.filter((f) => allowed(f) && (place.value === 'all' || (place.value === 'stored' ? f.source !== 'linked' : f.rootId === place.value))));
const searching = computed(() => !!q.value.trim() || place.value === 'all' || favs.value);
const subfolders = computed(() => {
  if (searching.value) return [];
  const base = folder.value === '/' ? '/' : folder.value + '/';
  const names = new Set();
  for (const f of inPlace.value) if (f.folder !== folder.value && f.folder.startsWith(base)) names.add(f.folder.slice(base.length).split('/')[0]);
  return [...names].sort((a, b) => a.localeCompare(b, currentLocale(), { numeric: true }));
});
const shown = computed(() => {
  const needle = q.value.trim().toLowerCase();
  return inPlace.value.filter((f) => (searching.value || f.folder === folder.value)
    && (kind.value === 'all' || kindOf(f) === kind.value)
    && (!favs.value || f.favourite)
    && (!needle || (f.name + ' ' + f.folder + ' ' + f.tags.join(' ')).toLowerCase().includes(needle)))
    .sort((a, b) => a.name.localeCompare(b.name, currentLocale(), { numeric: true }));
});
const kindsHere = computed(() => ['all', ...['image', 'pdf', 'audio', 'video', 'document', 'link', 'other'].filter((k) => (!props.kinds || props.kinds.includes(k)) && inPlace.value.some((f) => kindOf(f) === k))]);
const crumbs = computed(() => folder.value.split('/').filter(Boolean).map((name, i, all) => ({ name, path: '/' + all.slice(0, i + 1).join('/') })));
const placeName = (id) => (id === 'all' ? t('library.all') : id === 'stored' ? t('library.stored') : (roots.value.find((r) => r.id === id) || {}).name || '');
const countIn = (id) => files.value.filter((f) => (id === 'stored' ? f.source !== 'linked' : f.rootId === id)).length;
const size = (n) => (n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB');

function enter(name) { folder.value = (folder.value === '/' ? '' : folder.value) + '/' + name; }
function up() { folder.value = folder.value.split('/').slice(0, -1).join('/') || '/'; }
const toggleFav = (f) => act(null, () => repo.files.update(f.id, { favourite: !f.favourite }));
async function remove(f) {
  if (!window.confirm(t('library.deleteConfirm', { name: f.name }))) return;
  await act(null, () => repo.files.trash(f.id));
}
async function unlink(r) {
  if (!window.confirm(t('library.unlinkConfirm', { name: r.name }))) return;
  if (place.value === r.id) place.value = 'all';
  await unlinkFolder(r.id);
}
function choose(f) {
  act(null, () => repo.files.update(f.id, { lastUsedAt: new Date().toISOString() }));
  emit(props.picking ? 'pick' : 'show', f);
}
</script>

<template>
  <div ref="browserEl" class="lib" :class="{ picking }">
    <nav class="places" :aria-label="t('library.folder')">
      <button class="place" :class="{ on: place === 'all' }" :aria-current="place === 'all' ? 'true' : undefined" @click="place = 'all'"><WidgetIcon name="Document" :size="16" />{{ t('library.all') }}</button>
      <button class="place" :class="{ on: place === 'stored' }" :aria-current="place === 'stored' ? 'true' : undefined" @click="place = 'stored'"><WidgetIcon name="Home" :size="16" />{{ t('library.stored') }} <span class="n">{{ countIn('stored') }}</span></button>
      <div v-for="r in roots" :key="r.id" class="root">
        <button class="place" :class="{ on: place === r.id }" :aria-current="place === r.id ? 'true' : undefined" @click="place = r.id"><WidgetIcon name="Briefcase" :size="16" />{{ r.name }} <span class="n">{{ countIn(r.id) }}</span></button>
        <div class="root-actions">
          <span v-if="library.indexing === r.id" class="w-muted small">{{ t('library.indexing', { name: r.name }) }}</span>
          <button v-else-if="library.reconnect[r.id]" class="btn-primary small" :title="t('library.reconnectHelp', { name: r.name })" @click="reconnect(r.id)">{{ t('library.reconnect') }}</button>
          <template v-else-if="!picking">
            <button class="link-btn small" @click="reindex(r.id)">{{ t('library.refresh') }}</button>
            <button class="link-btn small" @click="unlink(r)">{{ t('library.unlink') }}</button>
          </template>
        </div>
      </div>
    </nav>

    <section class="main">
      <div class="filters">
        <input v-model="q" class="search" type="search" :placeholder="t('library.search')" :aria-label="t('library.search')" />
        <div class="chips" role="group">
          <button v-for="k in kindsHere" :key="k" class="chip-k" :class="{ on: kind === k }" :aria-pressed="kind === k" @click="kind = k">{{ t('library.kinds.' + k) }}</button>
          <button class="chip-k" :class="{ on: favs }" :aria-pressed="favs" @click="favs = !favs">★ {{ t('library.favourites') }}</button>
        </div>
      </div>
      <div v-if="!searching" class="crumbs">
        <button class="link-btn" @click="folder = '/'">{{ placeName(place) }}</button>
        <template v-for="c in crumbs" :key="c.path"><span aria-hidden="true">›</span><button class="link-btn" @click="folder = c.path">{{ c.name }}</button></template>
        <button v-if="folder !== '/'" class="btn-ghost small up" @click="up">↑ {{ t('library.up') }}</button>
      </div>

      <div v-if="!files.length" class="empty">
        <strong>{{ t('library.emptyTitle') }}</strong>
        <span>{{ t('library.emptyText') }}</span>
      </div>
      <div v-else class="grid">
        <button v-for="name in subfolders" :key="'d' + name" class="card folder" @click="enter(name)">
          <div class="folder-icon" aria-hidden="true">📁</div>
          <span class="name">{{ name }}</span>
        </button>
        <div v-for="f in shown.slice(0, limit)" :key="f.id" class="card" :class="{ chosen: selected && selected.includes(f.id) }" :data-file="f.name">
          <button class="pick-area" :data-file-id="f.id" :title="f.name" :aria-label="(picking ? t('library.pick') : t('library.show')) + ': ' + f.name" :aria-pressed="selected ? selected.includes(f.id) : undefined" @click="choose(f)">
            <LibraryThumb :file="f" />
            <span class="name">{{ f.name }}</span>
            <span class="meta">{{ f.source === 'link' ? f.url : size(f.size) }}<template v-if="searching && f.folder !== '/'"> · {{ f.folder }}</template></span>
          </button>
          <div class="card-actions">
            <button class="icon-btn" :class="{ fav: f.favourite }" :aria-pressed="f.favourite" :aria-label="(f.favourite ? t('library.unfavourite') : t('library.favourite')) + ': ' + f.name" @click="toggleFav(f)">★</button>
            <template v-if="!picking">
              <button class="icon-btn" :aria-label="t('library.open') + ': ' + f.name" :title="t('library.open')" @click="openFile(f)">↗</button>
              <button v-if="f.source !== 'linked'" class="icon-btn" :aria-label="t('library.delete') + ': ' + f.name" :title="t('library.delete')" @click="remove(f)">🗑</button>
            </template>
          </div>
        </div>
      </div>
      <p v-if="files.length && !shown.length && !subfolders.length" class="w-muted">{{ t('library.nothing') }}</p>
      <button v-if="shown.length > limit" class="btn-ghost more" @click="limit += 60">{{ t('library.more') }}</button>
    </section>
  </div>
</template>

<style scoped>
.lib { display: grid; grid-template-columns: 230px 1fr; gap: 18px; min-height: 0; }
.lib.picking { grid-template-columns: 200px 1fr; }
.places { display: flex; flex-direction: column; gap: 4px; }
.place { display: flex; align-items: center; gap: 8px; width: 100%; padding: 8px 10px; border-radius: 9px; text-align: left; font-size: 14px; font-weight: 600; color: var(--ink); }
.place:hover { background: var(--cloud); }
.place.on { background: var(--signal-soft); color: var(--signal-ink); }
.place .n { margin-left: auto; font-size: 12px; color: var(--muted); }
.root-actions { display: flex; gap: 8px; padding: 0 10px 6px 34px; flex-wrap: wrap; }
.small { font-size: 12.5px; }
.main { min-width: 0; display: flex; flex-direction: column; gap: 12px; }
.filters { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
.search { flex: 1 1 220px; border: 1px solid var(--line-strong); border-radius: 9px; padding: 8px 11px; font: inherit; font-size: 14px; background: var(--surface); }
.chips { display: flex; flex-wrap: wrap; gap: 6px; }
.chip-k { padding: 6px 12px; border-radius: 999px; border: 1px solid var(--line-strong); background: var(--surface); font-size: 13px; font-weight: 600; color: var(--ink); }
.chip-k.on { background: var(--ink); border-color: var(--ink); color: #fff; }
.crumbs { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; font-size: 14px; color: var(--muted); }
.up { margin-left: auto; }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 12px; }
.picking .grid { grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); }
.card { position: relative; display: flex; flex-direction: column; border: 1px solid var(--line); border-radius: 12px; background: var(--surface); padding: 8px; gap: 6px; text-align: left; }
.card:hover { border-color: var(--line-strong); box-shadow: var(--shadow-sm); }
.card.chosen { border-color: var(--signal); box-shadow: 0 0 0 2px var(--signal); }
.card.chosen::after { content: '✓'; position: absolute; top: 8px; right: 8px; display: grid; place-items: center; width: 24px; height: 24px; border-radius: 50%; background: var(--signal); color: #fff; font-weight: 800; font-size: 14px; }
.pick-area { display: flex; flex-direction: column; gap: 6px; text-align: left; padding: 0; min-width: 0; }
.name { font-size: 13.5px; font-weight: 600; color: var(--ink); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pick-area .name { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; white-space: normal; overflow-wrap: anywhere; }
.meta { font-size: 12px; color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.card-actions { display: flex; gap: 2px; justify-content: flex-end; }
.icon-btn { width: 30px; height: 28px; border-radius: 7px; color: var(--muted); font-size: 15px; display: grid; place-items: center; }
.icon-btn:hover { background: var(--cloud); color: var(--ink); }
.icon-btn.fav { color: #C98A00; }
.folder { align-items: center; justify-content: center; min-height: 120px; }
.folder-icon { font-size: 40px; }
.empty { display: flex; flex-direction: column; gap: 6px; padding: 40px 20px; text-align: center; color: var(--muted); }
.empty strong { color: var(--ink); font-size: 17px; }
.more { align-self: center; }
@media (max-width: 900px) { .lib { grid-template-columns: 1fr; } }
</style>
