<script setup>
// Journal prompts, sorted by topic: the starter prompts (about me, imagine, feelings and kindness,
// learning, Canada and our town, nature and science, opinions) and your own. "Today's prompt" picks
// one not used yet in the topic, and keeps it all day; a count shows how many have been used.
import { ref, computed } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { makeBank, inTopic, pickToday } from '../../kit/data/journal.js';
import { today } from '../../kit/day.js';
import { t, tl } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
// Version 2: journals made before topics kept the old starter list as their own prompts; those prompts
// are in the bank now, so the copy goes.
const LEGACY_EN = ['What did you learn today?', 'What are you grateful for today?', 'Describe your favourite place and why you like it.', 'If you could be any animal for a day, which would you be and why?', 'Write about a time you were kind to someone.', 'What would you do with a million dollars?', 'Describe your perfect weekend.', 'If you could travel anywhere in Canada, where would you go?', 'What is something new you would like to try?', 'Who is your hero and why?', 'What is your favourite season on the coast and why?', 'What is one thing you are proud of?', 'If you could invent something, what would it be?', 'What does kindness mean to you?', 'Describe a challenge you overcame.', 'What would your dream classroom look like?', 'What is your favourite book and why?', 'Finish this story: The door slowly opened and...', 'What makes you feel happy?', 'If you could ask a whale one question, what would it be?'];
const s = useWidgetState(props, { prompts: [], starter: true, topic: 'all', index: 0, used: {}, today: null }, {
  version: 2,
  migrate: {
    2: (d) => {
      const old = [tl('widgets.journal.prompts'), LEGACY_EN].map((l) => JSON.stringify(l));
      return Array.isArray(d.prompts) && d.prompts.length && old.includes(JSON.stringify(d.prompts)) ? { ...d, prompts: [] } : d;
    },
  },
});

const TOPICS = ['me', 'imagine', 'feelings', 'learning', 'canada', 'nature', 'opinion'];
const starter = computed(() => (s.starter ? Object.fromEntries(TOPICS.map((k) => [k, tl('widgets.journal.bank.' + k)])) : {}));
const bank = computed(() => makeBank(s.prompts, starter.value));
const list = computed(() => inTopic(bank.value, s.topic));
const ownTopics = computed(() => [...new Set(bank.value.filter((p) => p.mine && p.topic).map((p) => p.topic))]);
const topicName = (k) => (TOPICS.includes(k) ? t('widgets.journal.topics.' + k) : k);

const day = today();
const todays = computed(() => (s.today && s.today.day === day && list.value.some((p) => p.text === s.today.text) ? s.today.text : null));
const cur = computed(() => (list.value.length ? list.value[Math.min(s.index, list.value.length - 1)].text : ''));
const shown = computed(() => (s.index === -1 && todays.value) || cur.value);
const usedCount = computed(() => list.value.filter((p) => s.used[p.text]).length);

function go(d) { const n = list.value.length; if (!n) return; const from = s.index < 0 ? Math.max(0, list.value.findIndex((p) => p.text === shown.value)) : s.index; s.index = (from + d + n) % n; }
function random() { const n = list.value.length; if (n > 1) { let i; do { i = Math.floor(Math.random() * n); } while (list.value[i].text === shown.value); s.index = i; } }
function showToday() {
  if (!todays.value) {
    const r = pickToday(list.value, s.used, day);
    s.used = r.used;
    s.today = { day, text: r.text };
  }
  s.index = -1;
}
function setTopic(k) { s.topic = k; s.index = 0; }
function startOver() { const next = { ...s.used }; for (const p of list.value) delete next[p.text]; s.used = next; }

const editing = ref(false);
const draft = ref('');
const draftStarter = ref(true);
function edit() { draft.value = s.prompts.join('\n'); draftStarter.value = s.starter; editing.value = true; }
function save() { s.prompts = draft.value.split('\n').map((x) => x.trim()).filter(Boolean); s.starter = draftStarter.value; s.index = 0; editing.value = false; }
</script>

<template>
  <div class="jn">
    <template v-if="editing">
      <div class="w-label">{{ t('widgets.journal.label') }}</div>
      <textarea v-model="draft" class="w-input edit" :aria-label="t('widgets.journal.label')"></textarea>
      <label class="w-muted starter"><input v-model="draftStarter" type="checkbox" /> {{ t('widgets.journal.starter') }}</label>
      <div class="w-row"><button class="w-btn" @click="editing = false">{{ t('widgets.common.cancel') }}</button><button class="w-btn primary" @click="save">{{ t('widgets.journal.save') }}</button></div>
    </template>
    <template v-else>
      <div class="jn-top">
        <select class="w-input" :value="s.topic" :aria-label="t('widgets.journal.topic')" @change="setTopic($event.target.value)">
          <option value="all">{{ t('widgets.journal.all') }}</option>
          <option v-if="bank.some((p) => p.mine)" value="mine">{{ t('widgets.journal.mine') }}</option>
          <option v-for="k in (s.starter ? TOPICS : [])" :key="k" :value="k">{{ topicName(k) }}</option>
          <option v-for="k in ownTopics.filter((x) => !TOPICS.includes(x))" :key="'o' + k" :value="k">{{ k }}</option>
        </select>
        <span v-if="s.index === -1 && todays" class="badge">★ {{ t('widgets.journal.today') }}</span>
      </div>
      <div class="prompt" aria-live="polite">{{ shown || t('widgets.journal.empty') }}</div>
      <div class="w-row">
        <button class="w-btn" :aria-label="t('widgets.journal.previous')" @click="go(-1)">‹</button>
        <button class="w-btn primary" @click="showToday">★ {{ t('widgets.journal.today') }}</button>
        <button class="w-btn" @click="random">{{ t('widgets.journal.random') }}</button>
        <button class="w-btn" :aria-label="t('widgets.journal.next')" @click="go(1)">›</button>
        <button class="w-btn" @click="edit">{{ t('widgets.common.edit') }}</button>
      </div>
      <div v-if="list.length" class="w-muted used">
        {{ t('widgets.journal.used', { n: usedCount, total: list.length }) }}
        <button v-if="usedCount" class="link" @click="startOver">{{ t('widgets.journal.startOver') }}</button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.jn { width: 100%; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2.5cqmin; padding: 4cqmin; text-align: center; }
.jn-top { display: flex; align-items: center; gap: 2cqmin; flex-wrap: wrap; justify-content: center; }
.badge { font: 700 clamp(10px, 3.8cqmin, 20px) var(--font); color: var(--yellow-ink); background: var(--yellow-soft); border-radius: 999px; padding: .2em .7em; }
.prompt { flex: 1; min-height: 0; overflow: auto; display: grid; place-items: center; font: 800 clamp(13px, 8cqmin, 70px)/1.2 var(--font-head); }
.edit { width: 100%; flex: 1; resize: none; }
.starter { display: flex; align-items: center; gap: .4em; }
.used { display: flex; align-items: center; gap: .6em; }
.link { text-decoration: underline; color: var(--signal-ink); font: inherit; }
</style>
