<script setup>
// Label a picture: your picture (or our drawing of a plant to start with) with numbered pins. Each
// pin's label stays hidden until you tap the pin or its number in the list, or show them all; "what's
// at pin 3?" before it's shown. In Edit, add a pin by tapping the picture, drag pins into place (or
// move them with the arrow keys), and type their labels.
import { ref, computed, nextTick, onUnmounted } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { useFile } from '../../kit/fileUrl.js';
import { saveWidgetData } from '../../data/widgetData.js';
import { pickFile } from '../../data/ui.js';
import { t, tl } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const SAMPLE_AT = [[50, 25], [74, 58], [50, 69], [37, 92]]; // flower, leaf, stem, roots on the plant
const s = useWidgetState(props, {
  fileId: null,
  pins: tl('widgets.labelPicture.sample').map((text, i) => ({ id: 'p' + i, x: SAMPLE_AT[i][0], y: SAMPLE_AT[i][1], text })),
  shown: [],
});
const file = useFile(() => s.fileId);
const editing = ref(false);
const placing = ref(false);
const ratio = ref(s.fileId ? 4 / 3 : 4 / 5); // the picture's width over its height, once it loads
const stage = ref(null);
const list = ref(null);

async function choose() {
  const doc = await pickFile({ kinds: ['image'], title: t('widgets.media.choosePicture'), folder: '/Pictures' });
  if (!doc) return;
  // a new picture needs its own pins
  Object.assign(s, { fileId: doc.id, pins: [], shown: [] });
  await saveWidgetData(props.widget, { fileId: doc.id, pins: [], shown: [] });
  editing.value = true;
}
function loaded(e) { if (e.target.naturalWidth) ratio.value = e.target.naturalWidth / e.target.naturalHeight; }

const isShown = (p) => s.shown.includes(p.id);
function toggle(p) { s.shown = isShown(p) ? s.shown.filter((id) => id !== p.id) : [...s.shown, p.id]; }
const allShown = computed(() => s.pins.length > 0 && s.pins.every(isShown));
function showAll(on) { s.shown = on ? s.pins.map((p) => p.id) : []; }

// editing: a tap on the picture places a pin; pins drag into place
const where = (e) => { const r = stage.value.getBoundingClientRect(); return [Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100)), Math.max(0, Math.min(100, ((e.clientY - r.top) / r.height) * 100))]; };
const round = (n) => Math.round(n * 10) / 10;
function place(e) {
  if (!placing.value) return;
  addPin(...where(e));
}
// from the keyboard, Add a pin puts one in the middle, to move with the arrow keys
function startPlacing(e) { if (e.detail === 0) addPin(50, 50); else placing.value = !placing.value; }
function addPin(x, y) {
  const id = 'p' + Date.now().toString(36);
  s.pins = [...s.pins, { id, x: round(x), y: round(y), text: '' }];
  placing.value = false;
  nextTick(() => { const el = list.value && list.value.querySelector(`[data-pin="${id}"]`); if (el) el.focus(); });
}
const dragging = ref(null); // { id, x, y }
function grab(e, p) {
  if (!editing.value) return;
  e.preventDefault();
  dragging.value = { id: p.id, x: p.x, y: p.y };
  window.addEventListener('pointermove', follow);
  window.addEventListener('pointerup', letGo, { once: true });
}
function follow(e) { if (dragging.value) [dragging.value.x, dragging.value.y] = where(e); }
function letGo() {
  window.removeEventListener('pointermove', follow);
  const d = dragging.value;
  dragging.value = null;
  if (d) s.pins = s.pins.map((p) => (p.id === d.id ? { ...p, x: round(d.x), y: round(d.y) } : p));
}
onUnmounted(() => { window.removeEventListener('pointermove', follow); window.removeEventListener('pointerup', letGo); });
const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
function nudge(e, p) {
  const d = ARROWS[e.key];
  if (!editing.value || !d) return;
  e.preventDefault();
  s.pins = s.pins.map((q) => (q.id === p.id ? { ...q, x: Math.max(0, Math.min(100, q.x + d[0])), y: Math.max(0, Math.min(100, q.y + d[1])) } : q));
}
const at = (p) => (dragging.value && dragging.value.id === p.id ? dragging.value : p);
function retext(p, text) { s.pins = s.pins.map((q) => (q.id === p.id ? { ...q, text: text.slice(0, 60) } : q)); }
function remove(p) { s.pins = s.pins.filter((q) => q.id !== p.id); s.shown = s.shown.filter((id) => id !== p.id); }
</script>

<template>
  <div class="lp">
    <div class="picture">
      <div ref="stage" class="stage" :class="{ placing }" :style="{ aspectRatio: ratio, '--r': ratio }" :data-no-drag="placing ? '' : null" @click="place">
        <img v-if="s.fileId && file.url.value" :src="file.url.value" alt="" @load="loaded" />
        <span v-else-if="s.fileId" class="w-muted missing">{{ file.missing.value ? t('widgets.media.missing') : '…' }}</span>
        <svg v-else viewBox="0 0 400 500" aria-hidden="true">
          <rect x="0" y="0" width="400" height="380" fill="#EAF5FB" />
          <rect x="0" y="380" width="400" height="120" fill="#A1764A" />
          <path d="M200 380 C190 410 170 432 148 470 M200 380 C206 420 218 446 242 480 M200 380 C200 420 196 452 198 490 M178 412 C164 420 150 422 134 432 M216 428 C232 432 250 430 268 442" stroke="#F3E3C3" stroke-width="5" fill="none" stroke-linecap="round" />
          <path d="M200 380 C196 320 206 260 200 168" stroke="#2E8B3E" stroke-width="10" fill="none" stroke-linecap="round" />
          <path d="M202 300 C240 268 292 278 312 298 C282 320 236 326 202 300 Z" fill="#3FA34D" />
          <path d="M204 299 L300 297" stroke="#2E8B3E" stroke-width="2" />
          <path d="M198 250 C160 220 110 228 88 250 C120 272 164 276 198 250 Z" fill="#3FA34D" />
          <path d="M196 250 L100 250" stroke="#2E8B3E" stroke-width="2" />
          <g fill="#E64C9A">
            <ellipse v-for="k in 6" :key="k" cx="200" cy="92" rx="22" ry="38" :transform="`rotate(${k * 60} 200 128)`" />
          </g>
          <circle cx="200" cy="128" r="24" fill="#F5C518" />
        </svg>
        <template v-for="(p, i) in s.pins" :key="p.id">
          <button class="pin" :class="{ lifted: dragging && dragging.id === p.id, open: isShown(p) }" :style="{ left: at(p).x + '%', top: at(p).y + '%' }" :aria-label="isShown(p) ? t('widgets.labelPicture.pinShown', { n: i + 1, text: p.text }) : t('widgets.labelPicture.pin', { n: i + 1 })" :aria-pressed="isShown(p)" @pointerdown.stop="grab($event, p)" @click.stop="editing || toggle(p)" @keydown="nudge($event, p)">{{ i + 1 }}</button>
          <span v-if="isShown(p) && p.text" class="tag" :class="{ left: at(p).x > 62 }" :style="{ left: at(p).x + '%', top: at(p).y + '%' }" aria-hidden="true">{{ p.text }}</span>
        </template>
      </div>
    </div>
    <div class="side">
      <ol ref="list" class="labels" :aria-label="t('widgets.labelPicture.labels')">
        <li v-for="(p, i) in s.pins" :key="p.id">
          <span class="num" aria-hidden="true">{{ i + 1 }}</span>
          <template v-if="editing">
            <input v-keep-typing class="w-input" :data-pin="p.id" :value="p.text" maxlength="60" :aria-label="t('widgets.labelPicture.label', { n: i + 1 })" @input="retext(p, $event.target.value)" />
            <button class="w-btn x" :aria-label="t('widgets.labelPicture.remove', { n: i + 1 })" @click="remove(p)">×</button>
          </template>
          <button v-else class="reveal" :aria-pressed="isShown(p)" :aria-label="isShown(p) ? t('widgets.labelPicture.pinShown', { n: i + 1, text: p.text }) : t('widgets.labelPicture.showOne', { n: i + 1 })" @click="toggle(p)">{{ isShown(p) ? p.text || '—' : '?' }}</button>
        </li>
      </ol>
      <p v-if="editing" class="w-muted help">{{ placing ? t('widgets.labelPicture.tapToPlace') : t('widgets.labelPicture.editHelp') }}</p>
      <div class="w-row bar">
        <template v-if="editing">
          <button class="w-btn" :class="{ primary: placing }" :aria-pressed="placing" @click="startPlacing">＋ {{ t('widgets.labelPicture.addPin') }}</button>
          <button class="w-btn" @click="choose">{{ s.fileId ? t('widgets.media.change') : t('widgets.media.choosePicture') }}</button>
          <button class="w-btn primary" @click="editing = false; placing = false">{{ t('widgets.labelPicture.done') }}</button>
        </template>
        <template v-else>
          <button class="w-btn" :disabled="!s.pins.length" @click="showAll(!allShown)">{{ allShown ? t('widgets.labelPicture.hideAll') : t('widgets.labelPicture.showAll') }}</button>
          <button class="w-btn" @click="editing = true">{{ t('widgets.labelPicture.edit') }}</button>
        </template>
      </div>
    </div>
  </div>
</template>

<style scoped>
.lp { width: 100%; height: 100%; display: flex; gap: 2cqmin; padding: 2cqmin; }
.picture { flex: 1 1 64%; min-width: 0; container-type: size; display: grid; place-items: center; }
.stage { position: relative; width: min(100cqw, calc(100cqh * var(--r))); border-radius: 1cqmin; background: var(--cloud); }
.stage.placing { cursor: crosshair; outline: 3px dashed var(--signal); outline-offset: 2px; }
.stage img, .stage svg { position: absolute; inset: 0; width: 100%; height: 100%; display: block; border-radius: inherit; }
.missing { position: absolute; inset: 0; display: grid; place-items: center; }
.pin { position: absolute; width: clamp(20px, 6.5cqmin, 44px); aspect-ratio: 1; transform: translate(-50%, -50%); border-radius: 50%; border: 3px solid #fff; background: var(--signal); color: #fff; font: 800 clamp(10px, 3.6cqmin, 22px)/1 var(--font-head); box-shadow: 0 2px 6px rgba(0, 0, 0, .35); touch-action: none; z-index: 2; }
.pin.open { background: var(--signal-ink); }
.pin.lifted { cursor: grabbing; transform: translate(-50%, -50%) scale(1.15); }
.pin:focus-visible { outline: 3px solid var(--ink); outline-offset: 2px; }
.tag { position: absolute; transform: translate(clamp(14px, 4.4cqmin, 28px), -50%); padding: .25em .55em; border-radius: .4em; background: #fff; color: var(--ink); font: 800 clamp(10px, 3.4cqmin, 22px)/1.1 var(--font-head); box-shadow: 0 2px 8px rgba(0, 0, 0, .25); white-space: nowrap; pointer-events: none; z-index: 3; }
.tag.left { transform: translate(calc(-100% - clamp(14px, 4.4cqmin, 28px)), -50%); }
.side { flex: 1 1 36%; min-width: 0; display: flex; flex-direction: column; gap: 1.2cqmin; }
.labels { flex: 1; min-height: 0; overflow: auto; list-style: none; display: flex; flex-direction: column; gap: .5em; }
.labels li { display: flex; align-items: center; gap: .5em; }
.num { flex: none; width: 1.8em; aspect-ratio: 1; border-radius: 50%; display: grid; place-items: center; background: var(--signal); color: #fff; font: 800 clamp(10px, 3.2cqmin, 18px)/1 var(--font-head); }
.reveal { flex: 1; min-width: 0; text-align: left; padding: .35em .6em; border-radius: .5em; border: 1px dashed var(--line-strong); background: var(--surface); font: 700 clamp(11px, 3.6cqmin, 22px)/1.2 var(--font); color: var(--ink); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.reveal[aria-pressed='true'] { border-style: solid; background: var(--signal-soft); }
.labels .w-input { flex: 1; min-width: 0; font-size: clamp(10px, 3.2cqmin, 18px); }
.x { flex: none; }
.help { font-size: clamp(9px, 2.8cqmin, 15px); }
.bar { flex: none; justify-content: flex-start; }
.bar .w-btn { font-size: clamp(10px, 3.2cqmin, 17px); }
</style>
