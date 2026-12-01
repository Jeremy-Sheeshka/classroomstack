<script setup>
// Todos: the teacher's own short list (photocopying, permission forms, emails). Add with Enter,
// tick to finish, clear the done ones.
import { ref, computed } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { title: t('widgets.todos.title'), items: [] }); // items: { id, text, done }
const draft = ref('');
const left = computed(() => s.items.filter((i) => !i.done).length);
let n = Date.now();
function add() {
  const text = draft.value.trim().slice(0, 200);
  if (!text) return;
  s.items = [...s.items, { id: 't' + (n++).toString(36), text, done: false }];
  draft.value = '';
}
const toggle = (it) => { s.items = s.items.map((x) => (x.id === it.id ? { ...x, done: !x.done } : x)); };
const remove = (it) => { s.items = s.items.filter((x) => x.id !== it.id); };
</script>

<template>
  <div class="td w-fill">
    <div class="head">
      <input v-model="s.title" class="title" :aria-label="t('widgets.todos.title')" />
      <span class="w-muted left">{{ t('widgets.todos.left', { n: left }) }}</span>
    </div>
    <form class="add" @submit.prevent="add">
      <input v-model="draft" class="w-input" :placeholder="t('widgets.todos.placeholder')" :aria-label="t('widgets.todos.add')" maxlength="200" />
      <button class="w-btn primary round" type="submit" :disabled="!draft.trim()" :aria-label="t('widgets.todos.add')" :title="t('widgets.todos.add')">+</button>
    </form>
    <ul class="items">
      <li v-for="it in s.items" :key="it.id" :class="{ done: it.done }">
        <label><input type="checkbox" :checked="it.done" @change="toggle(it)" /><span>{{ it.text }}</span></label>
        <button class="x" :aria-label="t('widgets.todos.remove', { text: it.text })" @click="remove(it)">×</button>
      </li>
    </ul>
    <div v-if="!s.items.length" class="w-muted">{{ t('widgets.todos.empty') }}</div>
    <button v-if="s.items.some((i) => i.done)" class="w-btn" @click="s.items = s.items.filter((i) => !i.done)">{{ t('widgets.todos.clearDone') }}</button>
  </div>
</template>

<style scoped>
.td { justify-content: flex-start; align-items: stretch; text-align: left; }
.head { display: flex; align-items: center; gap: 2cqmin; }
.title { flex: 1; min-width: 0; border: none; background: none; font: 800 clamp(12px, 6cqmin, 34px)/1.2 var(--font-head); color: var(--ink); outline: none; }
.title:focus { box-shadow: 0 2px 0 var(--signal); }
.add { display: flex; gap: 1.5cqmin; min-width: 0; }
.left { flex: none; white-space: nowrap; }
.add .w-input { flex: 1; min-width: 0; }
.items { list-style: none; flex: 1; min-height: 0; overflow: auto; display: flex; flex-direction: column; gap: 1cqmin; }
.items li { display: flex; align-items: center; gap: 1.5cqmin; padding: .35em .5em; border-radius: .5em; background: var(--cloud); font: 600 clamp(11px, 4.6cqmin, 26px)/1.25 var(--font); }
.items label { flex: 1; display: flex; align-items: center; gap: .6em; cursor: pointer; }
.items input[type=checkbox] { width: 1.1em; height: 1.1em; accent-color: var(--green); flex: none; }
.items li.done span { text-decoration: line-through; color: var(--muted); }
.x { width: 1.6em; height: 1.6em; border-radius: .4em; color: var(--muted); font-size: 1em; }
.x:hover { background: var(--line); color: var(--ink); }
</style>
