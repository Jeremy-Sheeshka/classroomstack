<script setup>
import { TOOL_BY_TYPE } from '@classroomstack/catalog';
import { t } from '../kit/i18n.js';
import { starters } from '../kit/starters.js';
import WidgetIcon from './WidgetIcon.vue';
defineEmits(['choose']);
</script>

<template>
  <div class="examples">
    <h3>{{ t('starters.title') }}</h3>
    <div class="starter-grid">
      <button v-for="starter in starters" :key="starter.id" @click="$emit('choose', starter.id)">
        <WidgetIcon :name="TOOL_BY_TYPE[starter.icon].icon" :size="28" />
        <span>{{ starter.id === 'fractions' ? t('builder.try') : t('starters.' + starter.id) }}
          <small aria-hidden="true">{{ t('starters.' + starter.id + 'Hint') }}</small>
        </span>
      </button>
    </div>
  </div>
</template>

<style scoped>
h3 { font: 690 17px/1.2 var(--font-head); margin-bottom: 12px; }
.examples { min-height: 0; padding: 2px; }
.starter-grid { display: grid; gap: 8px; grid-template-columns: repeat(auto-fit, minmax(min(100%, 242px), 1fr)); }
button { display: flex; align-items: center; text-align: left; padding: 8px 12px; gap: 12px; background: var(--surface); border: 1px solid var(--line-strong); border-radius: 10px; min-height: 54px; font-weight: 650; font-size: 15px; }
button:hover { border-color: var(--signal); background: var(--signal-soft); }
small { display: block; font-weight: 450; color: var(--muted); font-size: 13px; margin-top: 4px; }
</style>
