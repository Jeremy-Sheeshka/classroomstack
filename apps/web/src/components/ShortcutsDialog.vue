<script setup>
import { MOD as mod } from '../kit/keys.js';
import { t } from '../kit/i18n.js';
import { useDialogFocus } from '../kit/dialogFocus.js';
import { ref } from 'vue';
const dialogCard = ref(null);
useDialogFocus(dialogCard);
const emit = defineEmits(['close']);
const GROUPS = [
  { title: t('shortcuts.everywhere'), keys: [[`${mod} + K  or  /`, t('shortcuts.find')], [`${mod} + Z`, t('shortcuts.undo')], [`${mod} + Shift + Z`, t('shortcuts.redo')], ['?', t('shortcuts.help')]] },
  { title: t('shortcuts.onScreen'), keys: [['Delete', t('shortcuts.deleteWidget')], [`${mod} + D`, t('shortcuts.duplicateWidget')], [t('shortcuts.arrowKeys'), t('shortcuts.nudge')], ['+ / −', t('shortcuts.resize')], ['D', t('shortcuts.draw')], ['Esc', t('shortcuts.deselect')]] },
  { title: t('shortcuts.presenting'), keys: [[t('shortcuts.rightOrSpace'), t('shortcuts.nextScreen')], ['←', t('shortcuts.previousScreen')], ['B', t('shortcuts.chime')], ['D', t('shortcuts.draw')], ['S', t('shortcuts.shade')], ['L', t('shortcuts.spotlight')], ['1 – 9', t('shortcuts.quickTimer')], ['0', t('shortcuts.stopTimer')], ['Esc', t('shortcuts.stop')]] },
];
</script>

<template>
  <div class="tc-modal" @click.self="emit('close')" @keydown.esc="emit('close')">
    <div ref="dialogCard" class="tc-modal-card" tabindex="-1" role="dialog" aria-labelledby="ks-title">
      <div class="tc-modal-head">
        <h3 id="ks-title">{{ t('shortcuts.title') }}</h3>
        <button class="tc-modal-x" :aria-label="t('shortcuts.close')" @click="emit('close')">×</button>
      </div>
      <div class="tc-modal-body">
        <section v-for="g in GROUPS" :key="g.title" class="ks-group">
          <h4>{{ g.title }}</h4>
          <dl>
            <template v-for="k in g.keys" :key="k[0]"><dt><kbd>{{ k[0] }}</kbd></dt><dd>{{ k[1] }}</dd></template>
          </dl>
        </section>
      </div>
    </div>
  </div>
</template>

<style scoped>
.ks-group h4 { font: 700 13px/1 var(--font-head); color: var(--muted); margin: 10px 0 6px; }
dl { display: grid; grid-template-columns: max-content 1fr; gap: 6px 14px; align-items: center; }
kbd { font: 600 12px/1 var(--font); background: var(--cloud); border: 1px solid var(--line-strong); border-bottom-width: 2px; border-radius: 6px; padding: 4px 7px; white-space: nowrap; }
dd { font-size: 14px; }
</style>
