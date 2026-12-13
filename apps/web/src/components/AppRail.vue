<script setup>
import { ref } from 'vue';
import WidgetIcon from './WidgetIcon.vue';
import { t } from '../kit/i18n.js'; // item labels are locale keys
defineProps({ active: { type: String, default: 'stacks' } });
const emit = defineEmits(['nav']);
const moreOpen = ref(false);
// Only sections that work today are listed; new ones are added as they're built (progress.md).
const mainItems = [
  { id: 'stacks', label: 'nav.stacks', icon: 'Home' },
  { id: 'templates', label: 'nav.templates', icon: 'Layout' },
  { id: 'materials', label: 'nav.library', icon: 'Document' },
];
const bottomItems = [
  { id: 'settings', label: 'nav.settings', icon: 'Gear' }
];
const moreItems = [
  { id: 'customize', label: 'nav.customize', icon: 'Theme' },
  { id: 'shortcuts', label: 'nav.shortcuts', icon: 'Help' },
  { id: 'feedback', label: 'nav.feedback', icon: 'Text' }
];
// Feedback is an email to the people who make Classroom Stack: the version and browser help, nothing else.
const FEEDBACK = 'hello@classroomstack.com';
function feedbackLink() {
  const about = `\n\n---\nClassroom Stack ${__APP_VERSION__} · ${navigator.userAgent}`;
  return `mailto:${FEEDBACK}?subject=${encodeURIComponent(t('nav.feedbackSubject'))}&body=${encodeURIComponent(about)}`;
}
function pick(id) {
  moreOpen.value = false;
  if (id === 'feedback') { window.location.href = feedbackLink(); return; }
  emit('nav', id);
}
</script>

<template>
  <nav class="rail">
    <div class="rail-group">
      <a class="rail-item" href="/?tools"><WidgetIcon name="3x3 Dot Grid" :size="19" /><span>{{ t('toolbox.title') }}</span></a>
      <button v-for="it in mainItems" :key="it.id" class="rail-item" :class="{ active: active === it.id }" :aria-current="active === it.id ? 'page' : undefined" :title="t(it.label)" @click="emit('nav', it.id)">
        <WidgetIcon :name="it.icon" :size="19" />
        <span>{{ t(it.label) }}</span>
      </button>
    </div>
    <div class="rail-group">
      <button v-for="it in bottomItems" :key="it.id" class="rail-item" :class="{ active: active === it.id }" :aria-current="active === it.id ? 'page' : undefined" :title="t(it.label)" @click="emit('nav', it.id)">
        <WidgetIcon :name="it.icon" :size="19" />
        <span>{{ t(it.label) }}</span>
      </button>
      <div class="rail-more" :class="{ open: moreOpen }">
        <button class="rail-item" @click="moreOpen = !moreOpen">
          <WidgetIcon name="3x3 Dot Grid" :size="19" />
          <span>{{ t('nav.more') }}</span>
        </button>
        <div v-if="moreOpen" class="rail-menu">
          <button v-for="it in moreItems" :key="it.id" class="rail-menu-item" @click="pick(it.id)">
            <WidgetIcon :name="it.icon" :size="16" /><span>{{ t(it.label) }}</span>
          </button>
        </div>
      </div>
    </div>
  </nav>
</template>
