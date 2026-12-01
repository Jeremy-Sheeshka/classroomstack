<script setup>
// Certificates: design one (a few designs of our own, a colour, the title, the awards and what each is for,
// who signs it and the date), then give one to every student in the class list: the same award for all,
// or one chosen for each. Show a student's on the board and award it with a celebration; print that one,
// or the whole class's at once, one to a page. Only the student ids and their awards are saved with the
// widget: the names stay in the class list.
import { ref, computed, watch } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { useClassList, openClassListEditor } from '../../kit/classList.js';
import { DESIGNS, CERT_COLOURS, certificateSvg } from '../../kit/certificate.js';
import { printPages } from '../../kit/printPages.js';
import { PAPERS } from '../../kit/data/poster.js';
import { celebrate } from '../../kit/celebrate.js';
import { playEffect } from '../../kit/soundboard.js';
import { t, tl, currentLocale } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, {
  title: t('widgets.certificates.defaultTitle'), design: 'classic', colour: CERT_COLOURS[0], awards: tl('widgets.certificates.sampleAwards'),
  signer: '', date: '', paper: 'letter', same: true, sameAward: 0, each: {}, who: null,
});
const roster = useClassList(props);
const students = computed(() => roster.present.value.map((p) => ({ id: p.id, name: p.name })));
const categories = computed(() => s.awards.map((l) => { const [name, reason] = l.split('|'); return { name: (name || '').trim(), reason: (reason || '').trim() }; }).filter((c) => c.name));
const current = computed(() => students.value.find((p) => p.id === s.who) || students.value[0] || null);
watch(students, (list) => { if (list.length && !list.some((p) => p.id === s.who)) s.who = list[0].id; }, { immediate: true });
function step(d) {
  const list = students.value, i = list.findIndex((p) => p.id === (current.value && current.value.id));
  if (list.length) s.who = list[(i + d + list.length) % list.length].id;
}
const awardOf = (p) => { const i = s.same ? s.sameAward : (s.each[p.id] ?? 0); return i >= 0 && i < categories.value.length ? i : i === -1 ? -1 : 0; };
function setAward(p, i) { s.each = { ...s.each, [p.id]: i }; }

const dateText = computed(() => {
  const [y, m, d] = (s.date || '').split('-').map(Number);
  const day = y ? new Date(y, m - 1, d) : new Date();
  return day.toLocaleDateString(currentLocale(), { year: 'numeric', month: 'long', day: 'numeric' });
});
// with no student, the board says whose name goes there; a printed one leaves the line to write on
function svgFor(p, { blank = false } = {}) {
  const i = p ? awardOf(p) : s.sameAward;
  const c = categories.value[i >= 0 ? i : 0] || { name: '', reason: '' };
  return certificateSvg({
    design: s.design, colour: s.colour, title: s.title, lead: t('widgets.certificates.lead'),
    name: p ? p.name : blank ? '' : t('widgets.certificates.placeholderName'), award: c.name, reason: c.reason,
    date: dateText.value, dateLabel: t('widgets.certificates.dateLabel'), signer: s.signer, signLabel: t('widgets.certificates.signLabel'),
  });
}
const svg = computed(() => svgFor(current.value));
const toPrint = computed(() => students.value.filter((p) => awardOf(p) !== -1));

const paperEl = ref(null);
function award() {
  playEffect('tada', 0.7);
  setTimeout(() => playEffect('applause', 0.5), 600);
  celebrate(paperEl.value, { pieces: 60 });
}
function print(list) {
  const paper = PAPERS[s.paper] || PAPERS.letter;
  const css = `.page{box-sizing:border-box;width:${paper.h}mm;height:${paper.w - 0.6}mm;padding:7mm;break-after:page;display:grid;place-items:center}.page:last-child{break-after:auto}.page svg{width:100%;height:100%}`;
  printPages({ title: s.title, size: `${s.paper === 'a4' ? 'A4' : 'letter'} landscape`, css, body: list.map((p) => `<section class="page">${svgFor(p, { blank: true })}</section>`).join('') });
}

// setting it up
const setup = ref(false);
const draft = ref('');
function openSetup() { draft.value = s.awards.join('\n'); setup.value = true; }
function done() {
  const lines = draft.value.split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 20);
  if (lines.length) s.awards = lines;
  setup.value = false;
}
</script>

<template>
  <div class="ct">
    <template v-if="!setup">
      <div ref="paperEl" class="paper" role="img" :aria-label="t('widgets.certificates.for', { name: current ? current.name : t('widgets.certificates.placeholderName') })" v-html="svg"></div>
      <div class="w-row bar">
        <template v-if="students.length">
          <button class="w-btn" :aria-label="t('widgets.certificates.previous')" @click="step(-1)">‹</button>
          <select v-model="s.who" class="w-input who" :aria-label="t('widgets.certificates.student')">
            <option v-for="p in students" :key="p.id" :value="p.id">{{ p.name }}</option>
          </select>
          <button class="w-btn" :aria-label="t('widgets.certificates.next')" @click="step(1)">›</button>
          <select v-if="!s.same && current" class="w-input" :value="awardOf(current)" :aria-label="t('widgets.certificates.award')" @change="setAward(current, Number($event.target.value))">
            <option v-for="(c, i) in categories" :key="i" :value="i">{{ c.name }}</option>
            <option :value="-1">{{ t('widgets.certificates.none') }}</option>
          </select>
        </template>
        <button v-else class="w-btn" @click="openClassListEditor(roster.info.value.classId, roster.info.value.className)">{{ t('widgets.common.addStudents') }}</button>
      </div>
      <div class="w-row foot">
        <button class="w-btn primary" @click="award">🎉 {{ t('widgets.certificates.awardIt') }}</button>
        <button class="w-btn" @click="print(current ? [current] : [null])">🖨️ {{ t('widgets.certificates.printOne') }}</button>
        <button class="w-btn" :disabled="!toPrint.length" @click="print(toPrint)">🖨️ {{ t('widgets.certificates.printAll', { n: toPrint.length }) }}</button>
        <button class="w-btn" @click="openSetup">{{ t('widgets.certificates.setUp') }}</button>
      </div>
    </template>

    <div v-else class="setup">
      <label class="field">{{ t('widgets.certificates.title') }}
        <input v-model="s.title" v-keep-typing class="w-input" maxlength="60" />
      </label>
      <div class="field">{{ t('widgets.certificates.design') }}
        <div class="w-row choices" role="radiogroup" :aria-label="t('widgets.certificates.design')">
          <button v-for="d in DESIGNS" :key="d" class="w-btn" role="radio" :aria-checked="s.design === d" :class="{ primary: s.design === d }" @click="s.design = d">{{ t('widgets.certificates.designs.' + d) }}</button>
        </div>
      </div>
      <div class="field">{{ t('widgets.certificates.colour') }}
        <div class="w-row choices" role="radiogroup" :aria-label="t('widgets.certificates.colour')">
          <button v-for="(c, i) in CERT_COLOURS" :key="c" class="swatch" role="radio" :aria-checked="s.colour === c" :aria-label="t('widgets.certificates.colourN', { n: i + 1 })" :style="{ background: c }" @click="s.colour = c"></button>
        </div>
      </div>
      <label class="field">{{ t('widgets.certificates.awards') }}
        <textarea v-model="draft" class="w-input awards" rows="5"></textarea>
        <span class="w-muted help">{{ t('widgets.certificates.awardsHelp') }}</span>
      </label>
      <div class="w-row two">
        <label class="field">{{ t('widgets.certificates.signedBy') }}
          <input v-model="s.signer" v-keep-typing class="w-input" maxlength="60" :placeholder="t('widgets.certificates.yourName')" />
        </label>
        <label class="field">{{ t('widgets.certificates.date') }}
          <input v-model="s.date" type="date" class="w-input" />
        </label>
        <label class="field">{{ t('widgets.poster.paper') }}
          <select v-model="s.paper" class="w-input"><option value="letter">{{ t('widgets.poster.letter') }}</option><option value="a4">A4</option></select>
        </label>
      </div>
      <fieldset class="field who-gets">
        <legend>{{ t('widgets.certificates.whoGets') }}</legend>
        <label class="radio"><input v-model="s.same" type="radio" :value="true" /> {{ t('widgets.certificates.sameForAll') }}
          <select v-model.number="s.sameAward" class="w-input" :disabled="!s.same" :aria-label="t('widgets.certificates.award')"><option v-for="(c, i) in categories" :key="i" :value="i">{{ c.name }}</option></select>
        </label>
        <label class="radio"><input v-model="s.same" type="radio" :value="false" /> {{ t('widgets.certificates.eachOwn') }}</label>
        <ul v-if="!s.same" class="each">
          <li v-for="p in students" :key="p.id">
            <span>{{ p.name }}</span>
            <select class="w-input" :value="awardOf(p)" :aria-label="t('widgets.certificates.awardFor', { name: p.name })" @change="setAward(p, Number($event.target.value))">
              <option v-for="(c, i) in categories" :key="i" :value="i">{{ c.name }}</option>
              <option :value="-1">{{ t('widgets.certificates.none') }}</option>
            </select>
          </li>
        </ul>
      </fieldset>
      <div class="w-row"><button class="w-btn primary" @click="done">{{ t('widgets.certificates.done') }}</button></div>
    </div>
  </div>
</template>

<style scoped>
.ct { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 1.2cqmin; padding: 2.5cqmin; }
.paper { flex: 1; min-height: 0; display: grid; place-items: center; }
.paper :deep(svg) { width: 100%; height: 100%; filter: drop-shadow(0 2px 6px rgba(0, 0, 0, .15)); }
.bar, .foot { flex: none; flex-wrap: wrap; justify-content: center; gap: .4em; }
.bar .w-btn, .bar .w-input, .foot .w-btn { font-size: clamp(10px, 3.2cqmin, 17px); }
.who { max-width: 40%; }
.setup { flex: 1; min-height: 0; overflow: auto; display: flex; flex-direction: column; gap: 1.6cqmin; font-size: clamp(11px, 3.2cqmin, 16px); }
.field { display: flex; flex-direction: column; gap: .3em; font-weight: 700; color: var(--ink); border: none; padding: 0; margin: 0; }
.field .w-input { font-weight: 500; font-size: inherit; }
.choices { flex-wrap: wrap; gap: .4em; justify-content: flex-start; }
.choices .w-btn { font-size: inherit; }
.swatch { width: 2em; height: 2em; border-radius: 50%; border: 2px solid var(--surface); box-shadow: 0 0 0 1px var(--line-strong); }
.swatch[aria-checked='true'] { box-shadow: 0 0 0 3px var(--ink); }
.awards { resize: vertical; min-height: 6em; }
.help { font-weight: 500; font-size: .9em; }
.two { flex-wrap: wrap; gap: 1em; justify-content: flex-start; align-items: flex-end; }
.who-gets legend { margin-bottom: .3em; }
.radio { display: flex; align-items: center; gap: .5em; font-weight: 600; }
.radio .w-input { font-size: inherit; }
.each { list-style: none; display: flex; flex-direction: column; gap: .3em; padding: .3em 0 0 1.6em; font-weight: 500; }
.each li { display: flex; align-items: center; justify-content: space-between; gap: .6em; }
.each .w-input { font-size: inherit; }
</style>
