<script setup>
// Link: a big button that opens a website in a new tab, or goes to another screen of this stack (a
// lesson's "next part", or back to the menu screen).
import { computed, inject } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import LinkPrompt from '../../kit/LinkPrompt.vue';
import { t } from '../../kit/i18n.js';
const props = defineProps({ widget: Object });
const s = useWidgetState(props, { url: '', title: '', screenId: null });
const host = computed(() => { try { return new URL(s.url).hostname.replace(/^www\./, ''); } catch { return s.url; } });
// the stack's screens, where there is a stack (not for a tool on its own)
const stack = inject('stackScreens', null);
const others = computed(() => (stack ? stack.screens.value.filter((x) => x.id !== props.widget.screenId) : []));
const target = computed(() => (stack && s.screenId ? stack.screens.value.find((x) => x.id === s.screenId) || null : null));
function chooseScreen(id) { if (id) Object.assign(s, { screenId: id, url: '' }); }
</script>

<template>
  <div v-if="s.screenId" class="w-fill">
    <template v-if="target">
      <button class="go" @click="stack.go(target.id)">{{ s.title || target.title }} →</button>
      <div class="w-muted">{{ t('widgets.link.toScreen') }}</div>
    </template>
    <template v-else-if="stack">
      <div class="w-muted">{{ t('widgets.link.screenGone') }}</div>
      <button class="w-btn" @click="s.screenId = null">{{ t('widgets.link.chooseAgain') }}</button>
    </template>
    <div v-else class="w-muted">{{ t('widgets.link.toScreen') }}</div>
  </div>
  <div v-else-if="!s.url" class="choose">
    <LinkPrompt :label="t('widgets.link.label')" @save="(u) => (s.url = u)" />
    <label v-if="others.length" class="w-muted or">{{ t('widgets.link.orScreen') }}
      <select class="w-input" :aria-label="t('widgets.link.orScreen')" @change="chooseScreen($event.target.value)">
        <option value="">…</option>
        <option v-for="x in others" :key="x.id" :value="x.id">{{ x.title }}</option>
      </select>
    </label>
  </div>
  <div v-else class="w-fill">
    <a class="go" :href="s.url" target="_blank" rel="noopener noreferrer">{{ s.title || host }} ↗</a>
    <div class="w-muted">{{ host }}</div>
  </div>
</template>

<style scoped>
.go { font: 800 clamp(13px, 8cqmin, 64px)/1.15 var(--font-head); color: #fff; background: var(--signal); padding: .5em .9em; border-radius: .5em; text-decoration: none; max-width: 100%; overflow: hidden; text-overflow: ellipsis; }
.go:hover { background: var(--signal-ink); }
button.go { border: none; cursor: pointer; }
.choose { width: 100%; height: 100%; display: flex; flex-direction: column; justify-content: center; }
.choose > :first-child { flex: none; height: auto; }
.or { display: flex; align-items: center; justify-content: center; gap: .5em; padding: 0 4cqmin 4cqmin; flex-wrap: wrap; }
</style>
