<script setup>
// One short tip on the home page, a different one each day. "Hide tips" turns them off (Settings
// turns them back on).
import { ref } from 'vue';
import { prefs, prefsReady } from '../data/prefs.js';
import { repo } from '../data/repo.js';
import { act } from '../data/status.js';
import { findKeys } from '../kit/keys.js';
import { t } from '../kit/i18n.js';
import enCA from '../locales/en-CA.js';

const COUNT = enCA.tips.list.length;
const index = ref(Math.floor(Date.now() / 86400000) % COUNT);
const next = () => { index.value = (index.value + 1) % COUNT; };
const hide = () => act(null, () => repo.settings.update({ prefs: { tips: false } }));
</script>

<template>
  <aside v-if="prefsReady && prefs.tips" class="tip" :aria-label="t('tips.label')">
    <span class="tip-label">{{ t('tips.label') }}</span>
    <span class="tip-text">{{ t('tips.list.' + index, { keys: findKeys }) }}</span>
    <span class="tip-actions">
      <button class="link-btn" @click="next">{{ t('tips.next') }}</button>
      <button class="link-btn" @click="hide">{{ t('tips.hide') }}</button>
    </span>
  </aside>
</template>

<style scoped>
.tip { display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap; margin-bottom: 18px; padding: 10px 14px; border-radius: 12px; background: var(--cloud); font-size: 14px; color: var(--ink); }
.tip-label { font: 800 11px/1 var(--font-head); letter-spacing: .05em; text-transform: uppercase; color: var(--signal-ink); }
.tip-text { flex: 1; min-width: 240px; }
.tip-actions { display: flex; gap: 12px; }
</style>
