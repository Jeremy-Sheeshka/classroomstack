<script setup>
import { reactive, ref } from 'vue';
import { useDialogFocus } from '../kit/dialogFocus.js';
import { settingsFor, fieldValue, buildPatches } from '../widgetSettings.js';
import { repo } from '../data/repo.js';
import { act } from '../data/status.js';
import { t, tx } from '../kit/i18n.js';

const props = defineProps({ widget: Object });
const emit = defineEmits(['close', 'updated']);
// focus moves into the panel when it opens (its first field), and back when it closes; Escape closes it
const panel = ref(null);
useDialogFocus(panel);

const fields = settingsFor(props.widget.type);
const values = reactive({});
for (const f of fields) values[f.key] = fieldValue(props.widget, f);
const optValue = (o) => (o && typeof o === 'object' ? o.value : o);
const optLabel = (o) => (o && typeof o === 'object' ? o.label : o);

async function save() {
  const { data, widget: top } = buildPatches(props.widget, fields, values);
  await act(t('widgetSettings.change'), async () => {
    await repo.widgets.patchData(props.widget.id, data);
    if (Object.keys(top).length) await repo.widgets.update(props.widget.id, top);
  });
  emit('updated', props.widget);
  emit('close');
}
function toggleVal(f) { values[f.key] = !values[f.key]; }
</script>

<template>
  <div ref="panel" class="ws-panel" role="dialog" tabindex="-1" :aria-label="t('widgetSettings.title')" @pointerdown.stop @keydown.esc.stop="emit('close')">
    <div class="ws-head">
      <strong>{{ t('widgetSettings.title') }}</strong>
      <button class="ws-x" :aria-label="t('widgetSettings.close')" @click="emit('close')">×</button>
    </div>
    <div class="ws-fields">
      <label v-for="f in fields" :key="f.key" class="ws-field">
        <span class="ws-label">{{ tx(f.label) }}</span>
        <textarea v-if="f.type === 'textarea'" v-model="values[f.key]" rows="3"></textarea>
        <select v-else-if="f.type === 'select'" v-model="values[f.key]">
          <option v-for="o in f.options" :key="optValue(o)" :value="optValue(o)">{{ tx(optLabel(o)) }}</option>
        </select>
        <input v-else-if="f.type === 'toggle'" type="checkbox" :checked="!!values[f.key]" @change="toggleVal(f)" />
        <input v-else-if="f.type === 'color'" type="color" v-model="values[f.key]" />
        <input v-else-if="f.type === 'number'" type="number" v-model.number="values[f.key]" :min="f.min" :max="f.max" :step="f.step" />
        <input v-else-if="f.type === 'date'" type="date" v-model="values[f.key]" />
        <input v-else type="text" v-model="values[f.key]" />
      </label>
    </div>
    <div class="ws-actions">
      <button class="btn-ghost" @click="emit('close')">{{ t('common.cancel') }}</button>
      <button class="btn-primary" @click="save">{{ t('common.save') }}</button>
    </div>
  </div>
</template>

<style scoped>
.ws-panel { width: 300px; max-height: calc(100vh - 160px); max-height: calc(100dvh - 160px); overflow: auto; background: var(--surface); border: 1px solid var(--line); border-radius: 16px; box-shadow: var(--shadow-lg); display: flex; flex-direction: column; }
.ws-head { display: flex; align-items: center; justify-content: space-between; padding: 12px 14px; border-bottom: 1px solid var(--line); font-family: var(--font-head); font-size: 14px; }
.ws-x { width: 24px; height: 24px; border-radius: 8px; background: var(--cloud); color: var(--muted); }
.ws-fields { display: flex; flex-direction: column; gap: 12px; padding: 14px; }
.ws-field { display: flex; flex-direction: column; gap: 5px; }
.ws-label { font-size: 12px; font-weight: 700; color: var(--muted); }
.ws-field input, .ws-field textarea, .ws-field select { border: 1px solid var(--line); border-radius: 9px; padding: 8px 10px; font-size: 13px; background: var(--surface); color: var(--ink); }
.ws-field textarea { resize: vertical; }
.ws-field input[type=checkbox] { width: 18px; height: 18px; padding: 0; }
.ws-actions { display: flex; gap: 8px; padding: 12px 14px; border-top: 1px solid var(--line); justify-content: flex-end; }
</style>
