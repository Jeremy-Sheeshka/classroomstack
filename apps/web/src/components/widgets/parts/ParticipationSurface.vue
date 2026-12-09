<script setup>
// What the class sees of the participation tracker. The done list shows on the board, so students can tap their
// own names when they finish. Turns stay at the desk: the board shows the invitation's wording instead.
import { computed, inject } from 'vue';
import ParticipationWidget from '../ParticipationWidget.vue';
import DoneList from './DoneList.vue';
import { PARTICIPATION_VERSION, useParticipationRoster } from './participationRoster.js';
import { today } from '../../../kit/day.js';
import { t } from '../../../kit/i18n.js';

defineOptions({ inheritAttrs: false });
const props = defineProps({ widget: Object });
const classFacing = inject('classFacing', false);
// The desk saves these; the board only reads them, straight from the saved data, so a change at the desk shows
// here at once (a second copy of the state would miss a change still waiting to be saved).
const data = computed(() => props.widget?.data || {});
const s = {
  get view() { const d = data.value; return (Number(d._v) >= 2 ? d.view : PARTICIPATION_VERSION.migrate[2](d).view) || ''; },
  get rosterMode() { return typeof data.value.rosterMode === 'string' ? data.value.rosterMode : 'auto'; },
  get listId() { return typeof data.value.listId === 'string' ? data.value.listId : ''; },
  get seatCount() { return Number.isFinite(data.value.seatCount) ? data.value.seatCount : 24; },
};
const { students, view } = useParticipationRoster(props, s, { readOnly: true });
const day = today();
</script>

<template>
  <template v-if="classFacing">
    <DoneList v-if="view === 'list' && students.length" :widget="widget" :students="students" :today="day" board />
    <div v-else class="participation-prompt"><p>{{ t('widgets.participation.prompt') }}</p></div>
  </template>
  <!-- Keep the desk's pending invitation and Undo when the teacher returns from Present. -->
  <KeepAlive><ParticipationWidget v-if="!classFacing" :widget="widget" /></KeepAlive>
</template>

<style scoped>
.participation-prompt { height: 100%; display: grid; align-content: center; padding: 8cqmin; background: var(--signal-soft); color: var(--signal-ink); }
.participation-prompt p { max-width: 30ch; margin: 0 auto; font: 700 clamp(16px, 8cqmin, 56px)/1.22 var(--font-head); text-wrap: balance; }
</style>
