<script setup>
// Step by step: an explanation revealed one step at a time (a worked example, an experiment, how to set up
// a page), each new step sliding in. Tap the steps, Next, or the arrow keys while it has focus (they move
// through the steps instead of the screens). As a story, each line is a speech bubble: start it with who's
// speaking ("🦊 Fox: Hello!"). It can read each step aloud. For a real animation or a simulation, the
// Embed tool shows its link.
import { ref, computed, watch } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { speak, canSpeak } from '../../kit/speech.js';
import { reducedMotion } from '../../data/prefs.js';
import { t, tl } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { title: t('widgets.steps.sampleTitle'), lines: tl('widgets.steps.sample'), shown: 1, look: 'steps', speak: false });
const total = computed(() => s.lines.length);
const shown = computed(() => Math.max(0, Math.min(total.value, s.shown)));
const visible = computed(() => s.lines.slice(0, shown.value));

// a story: "🦊 Fox: Hello!" is the fox saying hello; a line without a speaker tells the story
const SPEAKER = /^(\p{Extended_Pictographic}(?:️|‍\p{Extended_Pictographic})*)?\s*([^:]{1,24}):\s+(.+)$/u;
const bubbles = computed(() => {
  const sides = new Map();
  return visible.value.map((line) => {
    const m = line.match(SPEAKER);
    if (!m) return { text: line };
    const name = m[2].trim();
    if (!sides.has(name)) sides.set(name, sides.size % 2 ? 'right' : 'left');
    return { face: m[1] || '🙂', name, text: m[3], side: sides.get(name) };
  });
});

function next() { if (s.shown < total.value) s.shown = shown.value + 1; }
function back() { if (s.shown > 1) s.shown = shown.value - 1; }
function onKey(e) {
  if (e.target.closest('input, textarea, select, button')) return;
  if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === ' ' || e.key === 'Enter') next();
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') back();
  else return;
  e.preventDefault();
  e.stopPropagation(); // the board would go to the next screen
}
watch(() => s.shown, (n, was) => { if (s.speak && n > was && s.lines[n - 1]) speak(s.lines[n - 1].replace(SPEAKER, '$2: $3')); });
const calm = computed(() => reducedMotion());

const editing = ref(false);
const draft = ref('');
const draftTitle = ref('');
function edit() { draft.value = s.lines.join('\n'); draftTitle.value = s.title; editing.value = true; }
function save() {
  const lines = draft.value.split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 20);
  if (lines.length) Object.assign(s, { lines, shown: 1 });
  s.title = draftTitle.value.trim().slice(0, 80);
  editing.value = false;
}
</script>

<template>
  <div class="sb" :class="{ calm }" tabindex="0" :aria-label="t('widgets.steps.keys')" @keydown="onKey">
    <template v-if="editing">
      <label class="field">{{ t('widgets.steps.titleLabel') }} <input v-model="draftTitle" class="w-input" maxlength="80" /></label>
      <div class="w-row looks" role="radiogroup" :aria-label="t('widgets.steps.look')">
        <button v-for="k in ['steps', 'story']" :key="k" class="w-btn" role="radio" :aria-checked="s.look === k" :class="{ primary: s.look === k }" @click="s.look = k">{{ t('widgets.steps.looks.' + k) }}</button>
      </div>
      <textarea v-model="draft" class="w-input lines" :aria-label="t('widgets.steps.linesLabel')"></textarea>
      <p class="w-muted help">{{ t('widgets.steps.help') }}</p>
      <div class="w-row">
        <button class="w-btn" @click="editing = false">{{ t('widgets.common.cancel') }}</button>
        <button class="w-btn primary" @click="save">{{ t('widgets.common.save') }}</button>
      </div>
    </template>
    <template v-else>
      <h3 v-if="s.title" class="title">{{ s.title }}</h3>
      <div class="body" data-no-drag @click="next">
        <ol v-if="s.look === 'steps'" class="steps" aria-live="polite">
          <li v-for="(line, i) in visible" :key="i" :class="{ now: i === shown - 1 }"><span class="n" aria-hidden="true">{{ i + 1 }}</span><span>{{ line }}</span></li>
        </ol>
        <div v-else class="story" aria-live="polite">
          <p v-for="(b, i) in bubbles" :key="i" class="line" :class="[b.side || 'tell', { now: i === shown - 1 }]">
            <template v-if="b.name"><span class="face" aria-hidden="true">{{ b.face }}</span><span class="bubble"><b>{{ b.name }}</b> {{ b.text }}</span></template>
            <template v-else>{{ b.text }}</template>
          </p>
        </div>
      </div>
      <div class="w-row bar">
        <span class="w-muted count" role="status">{{ t('widgets.steps.count', { n: shown, total }) }}</span>
        <button class="w-btn" :disabled="shown <= 1" :aria-label="t('widgets.steps.back')" @click="back">‹</button>
        <button class="w-btn primary" :disabled="shown >= total" @click="next">{{ t('widgets.steps.next') }} ›</button>
        <button class="w-btn" :disabled="shown >= total" @click="s.shown = total">{{ t('widgets.steps.all') }}</button>
        <button class="w-btn" :disabled="shown <= 1" @click="s.shown = 1">{{ t('widgets.steps.again') }}</button>
        <button v-if="canSpeak()" class="w-btn" :aria-pressed="s.speak" :class="{ primary: s.speak }" :title="t('widgets.steps.readAloud')" :aria-label="t('widgets.steps.readAloud')" @click="s.speak = !s.speak">🔊</button>
        <button class="w-btn" @click="edit">{{ t('widgets.common.edit') }}</button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.sb { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 1.4cqmin; padding: 2.5cqmin; outline: none; }
.sb:focus-visible { box-shadow: inset 0 0 0 3px var(--signal); border-radius: 12px; }
.title { flex: none; font: 800 clamp(14px, 6.6cqmin, 52px)/1.15 var(--font-head); color: var(--ink); }
.body { flex: 1; min-height: 0; overflow: auto; cursor: pointer; }
.steps { list-style: none; display: flex; flex-direction: column; gap: .5em; font: 600 clamp(13px, 6cqmin, 46px)/1.3 var(--font); color: var(--ink); }
.steps li { display: flex; gap: .55em; align-items: baseline; padding: .25em .45em; border-radius: .45em; color: var(--muted); animation: rise .45s ease-out both; }
.steps li.now { color: var(--ink); background: var(--signal-soft); font-weight: 700; }
.n { flex: none; width: 1.5em; height: 1.5em; border-radius: 50%; display: inline-grid; place-items: center; background: var(--cloud); font: 800 .7em/1 var(--font-head); color: var(--ink); transform: translateY(-.1em); }
.now .n { background: var(--signal); color: #fff; }
.story { display: flex; flex-direction: column; gap: .6em; font: 600 clamp(13px, 5.6cqmin, 42px)/1.3 var(--font); color: var(--ink); }
.line { display: flex; align-items: flex-end; gap: .45em; animation: rise .45s ease-out both; }
.line.right { flex-direction: row-reverse; }
.line.tell { justify-content: center; text-align: center; font-style: italic; color: var(--muted); }
.face { flex: none; font-size: 1.7em; line-height: 1; }
.bubble { max-width: 78%; padding: .45em .7em; border-radius: 1em; background: var(--cloud); }
.left .bubble { border-bottom-left-radius: .2em; }
.right .bubble { border-bottom-right-radius: .2em; background: var(--signal-soft); }
.line:not(.now) { opacity: .75; }
@keyframes rise { from { opacity: 0; transform: translateY(.7em); } to { opacity: 1; transform: none; } }
.calm .steps li, .calm .line { animation: none; }
@media (prefers-reduced-motion: reduce) { .steps li, .line { animation: none; } }
.bar { flex: none; flex-wrap: wrap; justify-content: center; gap: .4em; }
.bar .w-btn { font-size: clamp(10px, 3.2cqmin, 17px); }
.count { font-size: clamp(10px, 3cqmin, 16px); margin-right: auto; }
.field { display: flex; flex-direction: column; gap: .3em; font-weight: 700; font-size: clamp(11px, 3.2cqmin, 16px); }
.field .w-input { font-size: inherit; font-weight: 500; }
.looks { justify-content: flex-start; }
.looks .w-btn { font-size: clamp(10px, 3.2cqmin, 16px); }
.lines { flex: 1; min-height: 0; resize: none; font-size: clamp(11px, 3.2cqmin, 16px); }
.help { font-size: clamp(10px, 2.8cqmin, 14px); }
</style>
