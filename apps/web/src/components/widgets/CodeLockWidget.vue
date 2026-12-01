<script setup>
// Code lock, for escape rooms and puzzles: the class works out the code and enters it; a wrong code
// shakes the lock, the right one opens it and shows your message (the next clue, or "Go to screen 2").
// Set the code (numbers or letters) and the message under "Set the lock"; it's hidden from the board.
import { ref, computed } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { playEffect } from '../../kit/soundboard.js';
import { t } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const s = useWidgetState(props, { code: '2468', message: t('widgets.codeLock.sampleMessage'), open: false, tries: 0 });
const entry = ref('');
const shaking = ref(false);
const letters = computed(() => /[A-Z]/i.test(s.code));
const KEYS = computed(() => (letters.value ? 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('') : ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0']));

function press(k) { if (entry.value.length < s.code.length) entry.value += k; }
function back() { entry.value = entry.value.slice(0, -1); }
function tryIt() {
  if (entry.value.toUpperCase() === s.code.toUpperCase()) {
    s.open = true;
    playEffect('tada', 0.6);
  } else {
    s.tries += 1;
    shaking.value = true;
    playEffect('oops', 0.5);
    setTimeout(() => { shaking.value = false; entry.value = ''; }, 500);
  }
}
function onKey(e) {
  if (s.open || setting.value) return;
  if (e.key === 'Enter') { if (entry.value.length !== s.code.length || e.target.closest('.foot')) return; e.preventDefault(); tryIt(); }
  else if (e.key === 'Backspace') { e.preventDefault(); back(); }
  else if (/^[a-z0-9]$/i.test(e.key)) { e.preventDefault(); press(e.key.toUpperCase()); }
}
function lockAgain() { Object.assign(s, { open: false, tries: 0 }); entry.value = ''; }

const setting = ref(false);
const draftCode = ref('');
const draftMessage = ref('');
function startSetting() { draftCode.value = s.code; draftMessage.value = s.message; setting.value = true; }
const validCode = computed(() => /^([0-9]{1,8}|[A-Za-z]{1,8})$/.test(draftCode.value.trim()));
function saveSetting() {
  if (!validCode.value) return;
  Object.assign(s, { code: draftCode.value.trim().toUpperCase(), message: draftMessage.value.slice(0, 300), open: false, tries: 0 });
  entry.value = '';
  setting.value = false;
}
</script>

<template>
  <div class="cl" tabindex="0" :aria-label="t('widgets.codeLock.keys')" @keydown="onKey">
    <template v-if="setting">
      <label class="field">{{ t('widgets.codeLock.code') }}
        <input v-model="draftCode" class="w-input" maxlength="8" autocomplete="off" :aria-invalid="!validCode" />
      </label>
      <p class="w-muted">{{ t('widgets.codeLock.codeHelp') }}</p>
      <label class="field">{{ t('widgets.codeLock.message') }}
        <textarea v-model="draftMessage" class="w-input msg" maxlength="300"></textarea>
      </label>
      <div class="w-row">
        <button class="w-btn" @click="setting = false">{{ t('widgets.common.cancel') }}</button>
        <button class="w-btn primary" :disabled="!validCode" @click="saveSetting">{{ t('widgets.common.save') }}</button>
      </div>
    </template>
    <template v-else-if="s.open">
      <div class="opened" role="status">
        <span class="big" aria-hidden="true">🔓</span>
        <p class="message">{{ s.message }}</p>
      </div>
      <div class="w-row"><button class="w-btn" @click="lockAgain">🔒 {{ t('widgets.codeLock.lockAgain') }}</button></div>
    </template>
    <template v-else>
      <div class="lock" :class="{ shake: shaking }">
        <span class="big" aria-hidden="true">🔒</span>
        <div class="slots" role="group" :aria-label="t('widgets.codeLock.entered', { n: entry.length, total: s.code.length })">
          <span v-for="i in s.code.length" :key="i" class="slot">{{ entry[i - 1] || '' }}</span>
        </div>
      </div>
      <div class="pad" :class="{ letters }">
        <button v-for="k in KEYS" :key="k" class="key" @click="press(k)">{{ k }}</button>
        <button class="key fn" :aria-label="t('widgets.codeLock.back')" @click="back">⌫</button>
        <button class="key go" :disabled="entry.length !== s.code.length" @click="tryIt">{{ t('widgets.codeLock.open') }}</button>
      </div>
      <div class="w-row foot">
        <span v-if="s.tries" class="w-muted">{{ t('widgets.codeLock.tries', { n: s.tries }) }}</span>
        <button class="w-btn" @click="startSetting">{{ t('widgets.codeLock.set') }}</button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.cl { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 1.5cqmin; padding: 2.5cqmin; outline: none; }
.cl:focus-visible { box-shadow: inset 0 0 0 3px var(--signal); border-radius: 12px; }
.lock { flex: none; display: flex; align-items: center; justify-content: center; gap: 2cqmin; }
.lock.shake { animation: shake .45s; }
@keyframes shake { 20%, 60% { transform: translateX(-3%); } 40%, 80% { transform: translateX(3%); } }
.big { font-size: clamp(22px, 12cqmin, 90px); line-height: 1; }
.slots { display: flex; gap: 1cqmin; }
.slot { width: 1.4em; height: 1.6em; display: grid; place-items: center; border-radius: .25em; background: #1d2530; color: #fff; font: 800 clamp(14px, 7cqmin, 52px)/1 var(--font-head); }
.pad { flex: 1; min-height: 0; display: grid; grid-template-columns: repeat(5, 1fr); gap: 1cqmin; }
.pad.letters { grid-template-columns: repeat(7, 1fr); }
.key { border-radius: 1.2cqmin; border: 1px solid var(--line-strong); background: var(--surface); font: 800 clamp(11px, 5cqmin, 34px)/1 var(--font-head); color: var(--ink); }
.pad.letters .key { font-size: clamp(9px, 3.6cqmin, 24px); }
.key:hover { background: var(--cloud); }
.key.fn { background: var(--cloud); }
.key.go { background: var(--signal); color: #fff; border-color: var(--signal); font-size: clamp(10px, 3.6cqmin, 22px); }
.key.go:disabled { opacity: .45; }
.foot { flex: none; justify-content: space-between; }
.foot .w-btn, .foot .w-muted { font-size: clamp(10px, 3.2cqmin, 18px); }
.opened { flex: 1; min-height: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2cqmin; text-align: center; animation: pop .4s ease; }
.message { font: 800 clamp(14px, 6.4cqmin, 48px)/1.2 var(--font-head); color: var(--ink); white-space: pre-line; }
@keyframes pop { from { transform: scale(.9); opacity: 0; } }
.field { display: flex; flex-direction: column; gap: .4em; font: 700 clamp(10px, 3.4cqmin, 18px) var(--font); }
.msg { min-height: 4em; resize: vertical; }
@media (prefers-reduced-motion: reduce) { .lock.shake, .opened { animation: none; } }
</style>
