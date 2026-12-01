<script setup>
// Name picker: picks a student fairly. Uses the class list for this stack's class (or names typed
// here), never repeats until everyone has had a turn, and skips students marked absent.
import { ref, computed } from 'vue';
import { parseNames, pickRandom } from '@classroomstack/core';
import { useWidgetState } from '../../kit/widgetState.js';
import { useClassList, openClassListEditor } from '../../kit/classList.js';
import { playSound } from '../../kit/audio.js';
import { reducedMotion } from '../../data/prefs.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { useClass: true, names: [], noRepeats: true, pickedIds: [], last: null, mode: 'wheel' });
const roster = useClassList(props);

const usingClass = computed(() => s.useClass && roster.present.value.length > 0);
const pool = computed(() => (usingClass.value
  ? roster.present.value.map((p) => ({ id: p.id, name: p.name }))
  : s.names.map((n) => ({ id: 'n:' + n.toLowerCase(), name: n }))));
const available = computed(() => (s.noRepeats ? pool.value.filter((p) => !s.pickedIds.includes(p.id)) : pool.value));
const lastName = computed(() => pool.value.find((p) => p.id === s.last)?.name || null);

// ---- wheel geometry (labels shrink as more names are added)
const PALETTE = ['#FFD9C9', '#C9F1DC', '#E3DBFB', '#FCEFC9', '#FFB3C1', '#B3E5FC', '#D1F5BE', '#FFF1B8', '#F3C4FB', '#FFE0A3'];
const wheelNames = computed(() => (available.value.length ? available.value : pool.value));
const seg = computed(() => 360 / Math.max(1, wheelNames.value.length));
const rotation = ref(0);
const spinning = ref(false);
const reveal = ref('');
function polar(r, deg) { const a = ((deg - 90) * Math.PI) / 180; return [100 + r * Math.cos(a), 100 + r * Math.sin(a)]; }
function segPath(i) {
  if (wheelNames.value.length === 1) return 'M100 100 m-88 0 a88 88 0 1 0 176 0 a88 88 0 1 0 -176 0';
  const a1 = i * seg.value, a2 = (i + 1) * seg.value;
  const p1 = polar(88, a1), p2 = polar(88, a2);
  return `M100 100 L${p1[0]} ${p1[1]} A88 88 0 ${a2 - a1 > 180 ? 1 : 0} 1 ${p2[0]} ${p2[1]} Z`;
}
function labelAt(i) { const mid = i * seg.value + seg.value / 2; const [x, y] = polar(56, mid); return { x, y, r: mid - 90 }; }
const labelSize = computed(() => Math.max(5, Math.min(14, 130 / Math.max(4, wheelNames.value.length))));
const shortName = (n) => (n.length > 12 ? n.slice(0, 11) + '…' : n);

function finish(person) {
  s.last = person.id;
  if (s.noRepeats && !s.pickedIds.includes(person.id)) s.pickedIds = [...s.pickedIds, person.id];
  spinning.value = false;
  playSound('pop');
}
function pick() {
  if (spinning.value || !available.value.length) return;
  const person = pickRandom(available.value.map((p) => ({ ...p, group: null, hidden: false })));
  if (!person) return;
  if (reducedMotion()) { finish(person); return; }
  spinning.value = true;
  if (s.mode === 'wheel') {
    const idx = wheelNames.value.findIndex((p) => p.id === person.id);
    const centre = idx * seg.value + seg.value / 2;
    const delta = ((360 - centre) - (rotation.value % 360) + 720) % 360;
    rotation.value += 360 * 5 + delta;
    setTimeout(() => finish(person), 4200);
  } else {
    let n = 0;
    const names = available.value;
    const timer = setInterval(() => {
      reveal.value = names[Math.floor(Math.random() * names.length)].name;
      if (++n > 14) { clearInterval(timer); reveal.value = person.name; finish(person); }
    }, 70 + n * 4);
  }
}
function resetTurns() { s.pickedIds = []; s.last = null; reveal.value = ''; }

// typed names (used when there's no class list, or when "use class list" is off)
const editingNames = ref(false);
const draft = ref('');
function editNames() {
  // Everyone uses the class list (a stack with no class shares one list); typed names only when
  // "Use the class list" is switched off in settings.
  if (s.useClass) { openClassListEditor(roster.info.value.classId, roster.info.value.className); return; }
  draft.value = s.names.join('\n');
  editingNames.value = true;
}
function saveNames() { s.names = parseNames(draft.value); editingNames.value = false; resetTurns(); }
</script>

<template>
  <div class="picker w-fill">
    <template v-if="editingNames">
      <textarea v-model="draft" class="w-input names-edit" :placeholder="t('widgets.common.onePerLine')" :aria-label="t('widgets.common.namesLabel')"></textarea>
      <div class="w-row"><button class="w-btn" @click="editingNames = false">{{ t('widgets.common.cancel') }}</button><button class="w-btn primary" @click="saveNames">{{ t('widgets.common.saveNames') }}</button></div>
    </template>

    <template v-else-if="!pool.length">
      <div class="w-label">{{ t('widgets.common.whoInClass') }}</div>
      <div class="w-muted">{{ t('widgets.picker.empty') }}</div>
      <button class="w-btn primary" @click="editNames">{{ t('widgets.common.addStudents') }}</button>
    </template>

    <template v-else>
      <div v-if="s.mode === 'wheel'" class="wheel-wrap">
        <svg viewBox="0 0 200 200" class="wheel" role="img" :aria-label="t('widgets.picker.wheelOf', { n: wheelNames.length })">
          <circle cx="100" cy="100" r="92" fill="var(--surface)" stroke="var(--ink)" stroke-width="3" />
          <g class="w-anim" :style="{ transform: `rotate(${rotation}deg)`, transformOrigin: '100px 100px', transition: spinning ? 'transform 4.1s cubic-bezier(.15,.7,.12,.99)' : 'none' }">
            <path v-for="(p, i) in wheelNames" :key="p.id" :d="segPath(i)" :fill="PALETTE[i % PALETTE.length]" stroke="#fff" stroke-width="1.2" />
            <text v-for="(p, i) in wheelNames" :key="'t' + p.id" :x="labelAt(i).x" :y="labelAt(i).y" text-anchor="middle" dominant-baseline="middle"
              :transform="`rotate(${labelAt(i).r} ${labelAt(i).x} ${labelAt(i).y})`" :style="{ fontSize: labelSize + 'px' }" class="wheel-label">{{ shortName(p.name) }}</text>
          </g>
          <circle cx="100" cy="100" r="12" fill="var(--surface)" stroke="var(--ink)" stroke-width="2.5" />
          <path d="M92 2 L108 2 L100 18 Z" fill="var(--red)" />
        </svg>
      </div>
      <div v-else class="card-reveal" :class="{ spinning }">{{ spinning ? reveal : (lastName || '?') }}</div>

      <div class="result" aria-live="polite">{{ !spinning && lastName ? lastName : '' }}</div>
      <div v-if="!available.length" class="w-muted">{{ t('widgets.picker.allDone') }}</div>
      <div class="w-row">
        <button class="w-btn primary" :disabled="spinning || !available.length" @click="pick">{{ s.mode === 'wheel' ? t('widgets.picker.spin') : t('widgets.picker.pick') }}</button>
        <button v-if="s.noRepeats && s.pickedIds.length" class="w-btn" :disabled="spinning" @click="resetTurns">{{ t('widgets.picker.startOver') }}</button>
        <button class="w-btn" :aria-label="s.mode === 'wheel' ? t('widgets.picker.toCards') : t('widgets.picker.toWheel')" :disabled="spinning" @click="s.mode = s.mode === 'wheel' ? 'card' : 'wheel'">{{ s.mode === 'wheel' ? t('widgets.picker.cards') : t('widgets.picker.wheel') }}</button>
        <button class="w-btn" :disabled="spinning" @click="editNames">{{ t('widgets.common.names') }}</button>
      </div>
      <div class="w-muted">{{ s.noRepeats ? t('widgets.picker.progress', { n: pool.length - available.length, total: pool.length }) : t('widgets.picker.count', { n: pool.length }) }}{{ usingClass && roster.info.value.className ? ' · ' + roster.info.value.className : '' }}</div>
    </template>
  </div>
</template>

<style scoped>
.picker { gap: 2cqmin; }
.wheel-wrap { width: min(100%, 58cqh); aspect-ratio: 1; flex: none; }
.wheel { width: 100%; height: 100%; }
.wheel-label { font-weight: 700; fill: var(--ink); }
.card-reveal { width: 80%; min-height: 34cqh; display: grid; place-items: center; border-radius: 4cqmin; background: var(--lavender); font: 800 clamp(16px, 13cqmin, 110px)/1.05 var(--font-head); color: var(--ink); padding: 3cqmin; word-break: break-word; }
.card-reveal.spinning { background: var(--sand); }
.result { min-height: 1.1em; font: 800 clamp(14px, 9cqmin, 80px)/1.1 var(--font-head); color: var(--signal-ink); }
.names-edit { width: 100%; flex: 1; resize: none; }
</style>
