<script setup>
// Choose a file for a widget: from the Library, or straight from this computer (it's then kept in
// Classroom Stack). Opened with pickFile() or pickFiles() (several at once) in data/ui.js.
import { ref, computed, watch, nextTick } from 'vue';
import LibraryBrowser from './LibraryBrowser.vue';
import { ui } from '../data/ui.js';
import { addFiles } from '../data/library.js';
import { t } from '../kit/i18n.js';

const input = ref(null);
const req = computed(() => ui.picker);
const chosen = ref([]); // several-at-once mode: the files picked so far
// Focus moves into the picker when it opens (so Esc and Tab work there) and back to where it was after.
const card = ref(null);
let returnTo = null;
watch(req, (open, was) => {
  chosen.value = [];
  if (open && !was) {
    returnTo = document.activeElement;
    nextTick(() => { const el = card.value && (card.value.querySelector('input[type="search"], input:not([type="file"])') || card.value); if (el) el.focus(); });
  } else if (!open && was && returnTo && returnTo.isConnected) { returnTo.focus(); returnTo = null; }
}, { immediate: true }); // the picker loads the first time it's needed, already open
const ACCEPT = { image: 'image/*', pdf: 'application/pdf,.pdf', audio: 'audio/*', video: 'video/*' };
const accept = computed(() => {
  const r = req.value;
  if (!r) return '';
  if (r.exts) return r.exts.map((e) => '.' + e).join(',');
  return r.kinds ? r.kinds.map((k) => ACCEPT[k]).filter(Boolean).join(',') : '';
});
const full = computed(() => req.value && chosen.value.length >= req.value.max);
function done(result) { const r = ui.picker; ui.picker = null; if (r) r.resolve(result ?? null); }
function toggle(doc) {
  const i = chosen.value.findIndex((d) => d.id === doc.id);
  if (i >= 0) chosen.value = chosen.value.filter((d) => d.id !== doc.id);
  else if (!full.value) chosen.value = [...chosen.value, doc];
}
function pick(doc) { if (req.value.multiple) toggle(doc); else done(doc); }
async function fromComputer(e) {
  const files = [...(e.target.files || [])];
  e.target.value = '';
  if (!files.length) return;
  const docs = await addFiles(req.value.multiple ? files : files.slice(0, 1), { folder: req.value.folder || '/' });
  if (!req.value.multiple) { if (docs[0]) done(docs[0]); return; }
  for (const d of docs) if (!chosen.value.some((c) => c.id === d.id) && !full.value) chosen.value = [...chosen.value, d];
}
</script>

<template>
  <div v-if="req" class="tc-modal" @click.self="done(null)" @keydown.esc="done(null)">
    <div ref="card" class="tc-modal-card picker-card" role="dialog" aria-modal="true" tabindex="-1" :aria-label="req.title || t('library.pickTitle')">
      <div class="tc-modal-head">
        <h3>{{ req.title || t('library.pickTitle') }}</h3>
        <div class="head-actions">
          <button class="btn-primary" @click="input.click()">{{ t('library.fromComputer') }}</button>
          <button class="tc-modal-x" :aria-label="t('shortcuts.close')" @click="done(null)">×</button>
        </div>
        <input ref="input" type="file" hidden :accept="accept" :multiple="req.multiple" :aria-label="t('library.fromComputer')" @change="fromComputer" />
      </div>
      <div class="tc-modal-body">
        <LibraryBrowser :kinds="req.kinds" :exts="req.exts" :selected="req.multiple ? chosen.map((d) => d.id) : null" picking @pick="pick" />
      </div>
      <div v-if="req.multiple" class="picker-foot">
        <span class="w-muted">{{ t('library.chosen', { n: chosen.length, max: req.max }) }}</span>
        <button class="btn-ghost" @click="done(null)">{{ t('widgets.common.cancel') }}</button>
        <button class="btn-primary" :disabled="!chosen.length" @click="done(chosen)">{{ t('library.useFiles', { n: chosen.length }) }}</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.picker-card { max-width: 980px; width: 100%; height: min(720px, calc(100vh - 40px)); height: min(720px, calc(100dvh - 40px)); }
.picker-card .tc-modal-body { flex: 1; min-height: 0; overflow: auto; }
.head-actions { display: flex; align-items: center; gap: 10px; }
.picker-foot { display: flex; align-items: center; justify-content: flex-end; gap: 10px; padding: 12px 20px; border-top: 1px solid var(--line); }
.picker-foot .w-muted { margin-right: auto; font-size: 14px; }
</style>
