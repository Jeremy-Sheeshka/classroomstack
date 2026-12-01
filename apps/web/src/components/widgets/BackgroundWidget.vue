<script setup>
// Background: a colour, a gradient or a picture from the Library for this screen (or for every screen,
// if this widget is on every screen).
import { useWidgetState } from '../../kit/widgetState.js';
import { repo } from '../../data/repo.js';
import { act } from '../../data/status.js';
import { pickFile } from '../../data/ui.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { colour: null });
const SWATCHES = ['#FFFFFF', '#F5F1E8', '#E5E7F5', '#DEEBE2', '#F6E3DE', '#F4EBD9', '#DCEBFF', '#FFE9F3', '#1D1F27', '#0F3D2E', '#14305A', '#4A1D3D',
  'linear-gradient(135deg,#DCEBFF,#F6E3DE)', 'linear-gradient(135deg,#DEEBE2,#E5E7F5)', 'linear-gradient(135deg,#FFF1B8,#FFD9C9)', 'linear-gradient(135deg,#14305A,#4A1D3D)'];
// The owner's wallpapers from the first Classroom Stack, by name.
const WALLPAPERS = [
  ['sunsetGlow', 'linear-gradient(to bottom right,#FFD9C9,#E3DBFB)'], ['mintSky', 'linear-gradient(to bottom right,#C9F1DC,#B3E5FC)'],
  ['sandSunrise', 'linear-gradient(to bottom right,#FCEFC9,#FFD9C9)'], ['softLavender', 'linear-gradient(to bottom right,#E3DBFB,#C9F1DC)'],
  ['duskIndigo', 'linear-gradient(to bottom right,#4338EE,#15161F)'],
];
async function pick(c, kind = null) {
  s.colour = c;
  const bg = c ? { kind: kind || (c.startsWith('linear') ? 'gradient' : 'colour'), value: c } : null;
  const w = props.widget;
  await act(t('widgets.background.change'), () => (w.screenId ? repo.screens.update(w.screenId, { background: bg }) : repo.stacks.update(w.stackId, { background: bg })));
}
async function choosePicture() {
  const doc = await pickFile({ kinds: ['image'], title: t('widgets.media.choosePicture'), folder: '/Backgrounds' });
  if (doc) await pick(doc.id, 'file');
}
</script>

<template>
  <div class="bgw">
    <div class="w-label">{{ t('widgets.background.title') }}</div>
    <div class="grid" role="radiogroup" :aria-label="t('widgets.background.colour')">
      <button v-for="c in SWATCHES" :key="c" class="sw" role="radio" :aria-checked="s.colour === c" :aria-label="t('widgets.background.swatch', { c })" :class="{ on: s.colour === c }" :style="{ background: c }" @click="pick(c)"></button>
      <button v-for="[name, c] in WALLPAPERS" :key="name" class="sw" role="radio" :aria-checked="s.colour === c" :aria-label="t('widgets.background.wallpapers.' + name)" :title="t('widgets.background.wallpapers.' + name)" :class="{ on: s.colour === c }" :style="{ background: c }" @click="pick(c)"></button>
    </div>
    <div class="w-row">
      <label class="w-muted">{{ t('widgets.background.yourOwn') }} <input type="color" :value="s.colour && s.colour.startsWith('#') ? s.colour : '#ffffff'" :aria-label="t('widgets.background.own')" @change="pick($event.target.value)" /></label>
      <button class="w-btn" @click="choosePicture">{{ t('widgets.media.choosePicture') }}</button>
      <button class="w-btn" :disabled="!s.colour" @click="pick(null)">{{ t('widgets.common.clear') }}</button>
    </div>
  </div>
</template>

<style scoped>
.bgw { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 2cqmin; padding: 3cqmin; }
.grid { flex: 1; min-height: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(max(26px, 13cqmin), 1fr)); gap: 1.5cqmin; align-content: start; }
.sw { aspect-ratio: 1; border-radius: 1.5cqmin; border: 1px solid var(--line-strong); }
.sw.on { outline: 3px solid var(--signal); outline-offset: 2px; }
</style>
