<script setup>
// Choose a file for a widget: from the Library, or straight from this computer (it's then kept in
// Classroom Stack). Opened with pickFile() or pickFiles() (several at once) in data/ui.js.
import { ref, computed, watch } from 'vue';
import LibraryBrowser from './LibraryBrowser.vue';
import { ui } from '../data/ui.js';
import { addFiles, addLink } from '../data/library.js';
import { linkName } from '../data/place.js';
import { t } from '../kit/i18n.js';
import { useDialogFocus } from '../kit/dialogFocus.js';

const input = ref(null);
const req = computed(() => ui.picker);
const chosen = ref([]); // several-at-once mode: the files picked so far
const card = ref(null);
useDialogFocus(card);
watch(req, () => { chosen.value = []; });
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
// A link pasted here (where links are wanted) is kept in the Library too, so it's there to use again:
// a YouTube or Vimeo link then plays as a video, and any other website shows inside the screen.
const takesLinks = computed(() => !!req.value?.kinds?.includes('link') && !req.value.multiple);
const link = ref('');
async function fromLink() {
  let url = link.value.trim();
  if (!url) return;
  if (!/^[a-z][a-z0-9+.-]*:/i.test(url)) url = 'https://' + url;
  let name;
  try {
    // a web address has no spaces, and a host with a dot in it (or a computer on the school network by its address)
    if (/\s/.test(url)) throw new Error('spaces');
    const u = new URL(url);
    if (!/^https?:$/.test(u.protocol) || !/(\.[a-z0-9-]+$)|^localhost$|^\d{1,3}(\.\d{1,3}){3}$|^\[[0-9a-f:]+\]$/i.test(u.hostname)) throw new Error('not a web address');
    name = linkName(u.href);
  } catch { linkBad.value = true; return; }
  const doc = await addLink(name, url);
  link.value = '';
  if (doc) done(doc);
}
const linkBad = ref(false);
watch(link, () => { linkBad.value = false; });
async function fromComputer(e) {
  const request = req.value;
  const files = [...(e.target.files || [])];
  e.target.value = '';
  if (!request || !files.length) return;
  const docs = await addFiles(request.multiple ? files : files.slice(0, 1), { folder: request.folder || '/' });
  if (req.value !== request) return;
  if (!request.multiple) { if (docs[0]) done(docs[0]); return; }
  for (const d of docs) if (!chosen.value.some((c) => c.id === d.id) && !full.value) chosen.value = [...chosen.value, d];
}
</script>

<template>
  <div v-if="req" class="tc-modal" @click.self="done(null)" @keydown.esc="done(null)">
    <div ref="card" class="tc-modal-card picker-card" role="dialog" aria-modal="true" tabindex="-1" :aria-label="req.title || t('library.pickTitle')">
      <div class="tc-modal-head">
        <h3>{{ req.title || t('library.pickTitle') }}</h3>
        <div class="head-actions">
          <button v-if="req.camera" class="btn-ghost" @click="done({ camera: true })">{{ t('desk.camera') }}</button>
          <button class="btn-primary" @click="input.click()">{{ t('library.fromComputer') }}</button>
          <button class="tc-modal-x" :aria-label="t('shortcuts.close')" @click="done(null)">×</button>
        </div>
        <input ref="input" type="file" hidden :accept="accept" :multiple="req.multiple" :aria-label="t('library.fromComputer')" @change="fromComputer" />
      </div>
      <form v-if="takesLinks" class="link-form" @submit.prevent="fromLink">
        <label for="picker-link">{{ t('library.pasteLink') }}</label>
        <input id="picker-link" v-model="link" class="w-input" type="text" inputmode="url" autocomplete="off" spellcheck="false" placeholder="https://" :aria-invalid="linkBad" :aria-describedby="linkBad ? 'picker-link-bad' : undefined" />
        <button class="btn-ghost" type="submit" :disabled="!link.trim()">{{ t('library.useLink') }}</button>
        <span v-if="linkBad" id="picker-link-bad" class="link-bad" role="alert">{{ t('library.linkBad') }}</span>
      </form>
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
.head-actions button { min-height: 44px; }
@media (max-width: 760px) {
  .tc-modal-head { flex-wrap: wrap; gap: 6px; }
  .head-actions { flex-wrap: wrap; gap: 6px; }
}
.link-form { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 10px; padding: 12px 20px; border-bottom: 1px solid var(--line); }
.link-form label { font-weight: 650; font-size: 14px; }
.link-form .w-input { flex: 1 1 260px; min-width: 0; font-size: 14px; padding: 8px 10px; }
.link-bad { flex-basis: 100%; color: var(--red-ink, #B42318); font-size: 13px; }
.picker-foot { display: flex; align-items: center; justify-content: flex-end; gap: 10px; padding: 12px 20px; border-top: 1px solid var(--line); }
.picker-foot .w-muted { margin-right: auto; font-size: 14px; }
</style>
