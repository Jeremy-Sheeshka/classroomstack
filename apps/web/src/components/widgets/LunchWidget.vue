<script setup>
// Lunch choice: students tap their name to choose (tap again to change); the counts are ready to copy
// for the office. Starts fresh each day.
import { ref, computed, onMounted } from 'vue';
import { lines } from '../../kit/lines.js';
import { useWidgetState } from '../../kit/widgetState.js';
import { useClassList, openClassListEditor } from '../../kit/classList.js';
import { playSound } from '../../kit/audio.js';
import { toast } from '../../data/status.js';
import { today } from '../../kit/day.js';
import { t, tl, currentLocale } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const COLOURS = ['#2B5CE6', '#12A05A', '#E8611B', '#8A3FE0', '#E13A8A', '#0E9E9A'];
const s = useWidgetState(props, { choices: tl('widgets.lunch.choices'), picks: {}, day: '' }); // picks: student id -> choice index
const roster = useClassList(props);
onMounted(() => { if (s.day !== today()) { s.picks = {}; s.day = today(); } });

const people = computed(() => [...roster.present.value].sort((a, b) => a.name.localeCompare(b.name, currentLocale())));
const counts = computed(() => s.choices.map((c, i) => people.value.filter((p) => s.picks[p.id] === i).length));
const notChosen = computed(() => people.value.filter((p) => s.picks[p.id] === undefined).length);
function tap(p) {
  s.day = today();
  const cur = s.picks[p.id];
  const next = cur === undefined ? 0 : cur + 1 < s.choices.length ? cur + 1 : undefined; // cycle through, then back to none
  const picks = { ...s.picks };
  if (next === undefined) delete picks[p.id]; else picks[p.id] = next;
  s.picks = picks;
  playSound('pop', { volume: 0.4 });
}
async function copy() {
  const text = `${today()}\n` + s.choices.map((c, i) => t('widgets.lunch.summary', { choice: c, n: counts.value[i] })).join('\n') + (notChosen.value ? `\n${t('widgets.lunch.notChosen')}: ${notChosen.value}` : '');
  try { await navigator.clipboard.writeText(text); toast(t('widgets.lunch.copied'), { kind: 'success' }); } catch { toast(text); }
}
const editing = ref(false);
const draft = ref('');
function edit() { draft.value = s.choices.join('\n'); editing.value = true; }
function save() { const c = lines(draft.value, { max: 6 }); if (c.length) { s.choices = c; s.picks = {}; } editing.value = false; }
</script>

<template>
  <div class="lc w-fill">
    <template v-if="editing">
      <textarea v-model="draft" class="w-input edit" :aria-label="t('widgets.lunch.choicesLabel')"></textarea>
      <div class="w-row"><button class="w-btn" @click="editing = false">{{ t('widgets.common.cancel') }}</button><button class="w-btn primary" @click="save">{{ t('widgets.lunch.saveChoices') }}</button></div>
    </template>
    <template v-else-if="!people.length">
      <div class="w-label">{{ t('widgets.lunch.title') }}</div>
      <div class="w-muted">{{ t('widgets.lunch.noStudents') }}</div>
      <button class="w-btn primary" @click="openClassListEditor(roster.info.value.classId, roster.info.value.className)">{{ t('widgets.lunch.addStudents') }}</button>
    </template>
    <template v-else>
      <div class="totals" aria-live="polite">
        <span v-for="(c, i) in s.choices" :key="c" class="total" :style="{ '--c': COLOURS[i % COLOURS.length] }"><b>{{ counts[i] }}</b> {{ c }}</span>
        <span class="total none"><b>{{ notChosen }}</b> {{ t('widgets.lunch.notChosen') }}</span>
      </div>
      <div class="w-muted">{{ t('widgets.lunch.help') }}</div>
      <div class="names">
        <button v-for="p in people" :key="p.id" class="name" :style="s.picks[p.id] !== undefined ? { '--c': COLOURS[s.picks[p.id] % COLOURS.length] } : null" :class="{ chosen: s.picks[p.id] !== undefined }"
          :aria-label="p.name + ': ' + (s.picks[p.id] !== undefined ? s.choices[s.picks[p.id]] : t('widgets.lunch.notChosen'))" @click="tap(p)">
          <span class="nm">{{ p.name }}</span><span v-if="s.picks[p.id] !== undefined" class="ch">{{ s.choices[s.picks[p.id]] }}</span>
        </button>
      </div>
      <div class="w-row">
        <button class="w-btn primary" @click="copy">{{ t('widgets.lunch.copy') }}</button>
        <button class="w-btn" @click="edit">{{ t('widgets.lunch.editChoices') }}</button>
        <button class="w-btn" :disabled="!Object.keys(s.picks).length" @click="s.picks = {}">{{ t('widgets.lunch.reset') }}</button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.lc { justify-content: flex-start; align-items: stretch; text-align: left; }
.totals { display: flex; flex-wrap: wrap; gap: 1.4cqmin; }
.total { padding: .35em .7em; border-radius: 99px; background: color-mix(in srgb, var(--c) 14%, var(--surface)); border: 2px solid var(--c); font: 700 clamp(11px, 4.2cqmin, 24px)/1.2 var(--font); }
.total.none { --c: #9AA4B6; }
.total b { font-family: var(--font-head); }
.names { flex: 1; min-height: 0; overflow: auto; display: grid; grid-template-columns: repeat(auto-fill, minmax(max(110px, 26cqmin), 1fr)); gap: 1.2cqmin; align-content: start; }
.name { display: flex; flex-direction: column; align-items: flex-start; gap: .15em; text-align: left; padding: .45em .6em; border-radius: .6em; border: 2px solid var(--line); background: var(--surface); font: 700 clamp(11px, 4.2cqmin, 24px)/1.2 var(--font); color: var(--ink); }
.name.chosen { border-color: var(--c); background: color-mix(in srgb, var(--c) 12%, var(--surface)); }
.ch { font-size: .75em; font-weight: 600; color: color-mix(in srgb, var(--c) 75%, #000); }
.edit { flex: 1; min-height: 0; resize: none; }
</style>
