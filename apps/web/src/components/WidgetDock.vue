<script setup>
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from 'vue';
// The dock: the board's own tools first (a file or link, the pen, text), then the teacher's tools: the
// ones they pinned, or else the ones they've put on boards most lately, then All tools.
import WidgetIcon from './WidgetIcon.vue';
import { WIDGETS, WIDGET_BY_TYPE } from '../widgets.js';
import { CLASSROOM_GROUPS, CLASSROOM_TOOLS, isClassroomTool } from '@classroomstack/catalog';
import { repo } from '../data/repo.js';
import { act } from '../data/status.js';
import { useLive } from '../data/live.js';
import { prefs } from '../data/prefs.js';
import { toast } from '../data/status.js';
import { t, tx } from '../kit/i18n.js';
// used: what's been put on boards lately ([{ type, createdAt }], newest first), read once when the stack opens
const props = defineProps({ present: { type: Array, default: () => [] }, drawing: { type: Boolean, default: false }, used: { type: Array, default: () => [] } });
const emit = defineEmits(['add', 'add-saved', 'resource', 'draw']);
const expanded = ref(true);
const moreOpen = ref(false);

// All tools opens with its search in focus (type to find), and closes with Escape or a click anywhere
// else, giving focus back to its button.
const moreBtn = ref(null);
const panel = ref(null);
const searchEl = ref(null);
function close() {
  moreOpen.value = false;
  nextTick(() => moreBtn.value && moreBtn.value.focus());
}
const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
const onDown = (e) => { if (!panel.value?.contains(e.target) && !moreBtn.value?.contains(e.target)) moreOpen.value = false; };
watch(moreOpen, (open) => {
  if (open) {
    nextTick(() => searchEl.value && searchEl.value.focus());
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('pointerdown', onDown, true);
  } else {
    window.removeEventListener('keydown', onKey, true);
    window.removeEventListener('pointerdown', onDown, true);
  }
});
onUnmounted(() => { window.removeEventListener('keydown', onKey, true); window.removeEventListener('pointerdown', onDown, true); });

// Always on the dock, as the board's own: Text (the pen and Add resource are buttons of their own).
const BOARD_TOOLS = ['text'];
const TEXT = WIDGET_BY_TYPE.text;
const MOST = 16;
// Before a teacher has used any, the dock offers the tools most teachers reach for first.
const STARTERS = ['timer', 'name-picker', 'random-number', 'letter-grid', 'teaching-clock', 'participation'];
const SHOWN = 6;
// The tools used most lately, from what the board view read when the stack opened: the dock keeps that order
// while the stack is open (a tool doesn't move under the teacher's hand mid-lesson), and reads it again next time.
const usual = computed(() => {
  const now = Date.now(), score = {};
  for (const u of props.used) {
    if (!isClassroomTool(u.type) || BOARD_TOOLS.includes(u.type)) continue;
    const days = Math.max(0, (now - Date.parse(u.createdAt)) / 864e5) || 0;
    score[u.type] = (score[u.type] || 0) + Math.pow(0.5, days / 14); // a tool used two weeks ago counts half
  }
  const ranked = Object.keys(score).sort((a, b) => score[b] - score[a]);
  const chosen = [...ranked, ...STARTERS.filter((type) => !ranked.includes(type))].slice(0, SHOWN);
  // in the catalogue's order, so a tool doesn't jump about as the counts change
  return CLASSROOM_TOOLS.map((tool) => tool.type).filter((type) => chosen.includes(type));
});
const docked = computed(() => {
  if (!Array.isArray(prefs.dock)) return usual.value;
  const pins = prefs.dock.filter((type) => isClassroomTool(type) && !BOARD_TOOLS.includes(type));
  return prefs.dock.length && !pins.length ? usual.value : pins;
});
const add = (wd) => emit('add', wd);
const mainWidgets = computed(() => docked.value.map((type) => WIDGET_BY_TYPE[type]));
// Tools keep their names on the dock while the names fit; when they don't (a narrow board, longer French
// names), the dock shows icons, with the names as tooltips, until there's room again.
const rowEl = ref(null);
const crowded = ref(false);
let namedWidth = 0;
function fitNames() {
  const row = rowEl.value;
  if (!row) { crowded.value = false; return; }
  if (!crowded.value) {
    namedWidth = row.scrollWidth;
    if (row.scrollWidth > row.clientWidth + 1) crowded.value = true;
  } else if (namedWidth && row.parentElement && row.parentElement.parentElement.clientWidth - 24 >= namedWidth) {
    crowded.value = false;
    nextTick(fitNames);
  }
}
let fitter = null;
onMounted(() => {
  if (typeof ResizeObserver === 'undefined') return;
  fitter = new ResizeObserver(() => fitNames());
  const host = rowEl.value?.parentElement?.parentElement;
  if (host) fitter.observe(host);
  nextTick(fitNames);
});
onUnmounted(() => fitter?.disconnect());
watch(() => [mainWidgets.value.length, mainWidgets.value.map((w) => tx(w.name)).join()], () => { crowded.value = false; nextTick(fitNames); });
const pinned = (type) => docked.value.includes(type);
const ownDock = computed(() => Array.isArray(prefs.dock));
function setDock(list) {
  prefs.dock = list; // straight away; saved with the settings (and to the account, when signed in)
  return act(null, () => repo.settings.update({ prefs: { dock: list } }));
}
function togglePin(wd) {
  const list = docked.value.filter((type) => type !== wd.type);
  if (list.length === docked.value.length) {
    if (list.length >= MOST) { toast(t('dock.full', { n: MOST })); return; }
    list.push(wd.type);
  }
  setDock(list);
}
function pick(wd) { moreOpen.value = false; query.value = ''; add(wd); }
const query = ref('');
const groups = computed(() => {
  const q = query.value.trim().toLowerCase();
  const all = [...WIDGETS].filter((w) => w.category !== 'activity' && (!q || (w.name + ' ' + w.description + ' ' + tx(w.name) + ' ' + tx(w.description)).toLowerCase().includes(q)));
  // the same three groups, in the same order, as the Classroom tools page
  return CLASSROOM_GROUPS.map((g) => ({ id: g.id, tools: g.types.map((type) => all.find((w) => w.type === type)).filter(Boolean) })).filter((g) => g.tools.length);
});
function isPresent(type) { return props.present.includes(type); }

// Widgets the teacher saved from a screen (the ☆ on a widget's toolbar), ready to add again.
const savedLive = useLive(() => repo.savedWidgets.list(), ['savedWidgets']);
const saved = computed(() => {
  const q = query.value.trim().toLowerCase();
  return (savedLive.value.value || []).filter((sw) => !q || sw.name.toLowerCase().includes(q));
});
const iconOf = (type) => (WIDGET_BY_TYPE[type] ? WIDGET_BY_TYPE[type].icon : 'Widget Library');
function pickSaved(sw) { moreOpen.value = false; query.value = ''; emit('add-saved', sw); }
async function removeSaved(sw) {
  if (!window.confirm(t('dock.removeSavedConfirm', { name: sw.name }))) return;
  await act(null, () => repo.savedWidgets.remove(sw.id));
}
</script>

<template>
  <!-- small (collapsed) version -->
  <button v-if="!expanded" class="dock-mini" :title="t('dock.openMenu')" :aria-label="t('dock.openMenu')" @click="expanded = true">
    <WidgetIcon name="3x3 Dot Grid" :size="22" />
  </button>

  <!-- toolbar version -->
  <div v-else class="dock named-dock" :class="{ crowded }">
    <div ref="rowEl" class="dock-row">
      <button class="dock-tile dock-resource" :title="t('stack.addResource')" @click="emit('resource')">
        <WidgetIcon name="Briefcase" :size="22" /><span>{{ t('stack.addResource') }}</span>
      </button>
      <button class="dock-tile dock-board dock-draw" :aria-pressed="drawing" :title="t('dock.drawHint')" @click="emit('draw')">
        <svg class="icon" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l4.5-1 10-10a2.1 2.1 0 0 0-3-3l-10 10z"/><path d="M13.5 7.5l3 3"/><path d="M14 20h6" opacity=".55"/></svg>
        <span>{{ t('stack.ink.draw') }}</span>
      </button>
      <button class="dock-tile dock-board" :class="{ present: isPresent('text') }" :title="tx(TEXT.description)" :aria-label="t('dock.add', { name: tx(TEXT.name) })" @click="add(TEXT)">
        <WidgetIcon :name="TEXT.icon" :size="24" /><span>{{ tx(TEXT.name) }}</span>
      </button>
      <span class="dock-sep" aria-hidden="true"></span>
      <button v-for="wd in mainWidgets" :key="wd.type" class="dock-tile" :class="{ present: isPresent(wd.type) }" :title="tx(wd.name)" :aria-label="t('dock.add', { name: tx(wd.name) })" @click="add(wd)">
        <WidgetIcon :name="wd.icon" :size="24" />
        <span>{{ tx(wd.name) }}</span>
      </button>
      <button ref="moreBtn" class="dock-tile dock-more" :class="{ open: moreOpen }" :title="t('dock.allTools')" :aria-label="t('dock.allTools')" :aria-expanded="moreOpen" @click="moreOpen = !moreOpen">
        <WidgetIcon name="3x3 Dot Grid" :size="24" />
        <span>{{ t('dock.allTools') }}</span>
      </button>
      <button class="dock-collapse" :title="t('dock.collapse')" :aria-label="t('dock.collapse')" @click="expanded = false">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 9l7 7 7-7"/></svg>
      </button>
    </div>

    <!-- all tools, grouped, with search -->
    <div v-if="moreOpen" ref="panel" class="tools-panel" role="dialog" :aria-label="t('dock.allTools')">
      <input ref="searchEl" v-model="query" class="tools-search" :placeholder="t('dock.findPlaceholder')" :aria-label="t('dock.findTool')" />
      <div class="tools-scroll">
        <section v-if="saved.length" class="tools-group">
          <h4>{{ t('dock.myWidgets') }}</h4>
          <div class="tools-grid">
            <div v-for="sw in saved" :key="sw.id" class="saved-item">
              <button class="tool-item" :title="sw.name" :data-saved-id="sw.id" @click="pickSaved(sw)"><WidgetIcon :name="iconOf(sw.type)" :size="22" /><span>{{ sw.name }}</span></button>
              <button class="saved-x" :aria-label="t('dock.removeSaved', { name: sw.name })" :title="t('dock.removeSaved', { name: sw.name })" @click="removeSaved(sw)">×</button>
            </div>
          </div>
        </section>
        <p v-if="!query" class="tools-hint">
          <span>{{ t('dock.pinHint') }}</span>
          <button v-if="ownDock" class="hint-link" @click="setDock(null)">{{ t('dock.usual') }}</button>
        </p>
        <section v-for="g in groups" :key="g.id" class="tools-group">
          <h4>{{ t('toolbox.group.' + g.id) }}</h4>
          <div class="tools-grid">
            <div v-for="wd in g.tools" :key="wd.type" class="pin-item">
              <button class="tool-item" :class="{ present: isPresent(wd.type) }" :title="tx(wd.description)" :data-tool-type="wd.type" @click="pick(wd)">
                <WidgetIcon :name="wd.icon" :size="22" /><span>{{ tx(wd.name) }}</span>
              </button>
              <button class="pin" :class="{ on: pinned(wd.type) }" :aria-pressed="pinned(wd.type)" :aria-label="t(pinned(wd.type) ? 'dock.unpin' : 'dock.pin', { name: tx(wd.name) })" :title="t(pinned(wd.type) ? 'dock.unpin' : 'dock.pin', { name: tx(wd.name) })" @click="togglePin(wd)">
                <svg viewBox="0 0 24 24" width="15" height="15" :fill="pinned(wd.type) ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M9 3h6l-1 6 4 4v2h-5v6l-1 1-1-1v-6H6v-2l4-4z" /></svg>
              </button>
            </div>
          </div>
        </section>
        <div v-if="!groups.length && !saved.length" class="tools-empty">{{ t('dock.noMatch', { q: query }) }}</div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.tools-panel { position: absolute; bottom: calc(100% + 10px); left: 50%; transform: translateX(-50%); width: min(640px, calc(100cqw - 24px)); max-height: min(60vh, 520px); max-height: min(60dvh, 520px); display: flex; flex-direction: column; gap: 10px; background: var(--surface); border: 1px solid var(--line); border-radius: 24px; /* 24 = its items' 10 + its 14 */ box-shadow: var(--shadow-lg); padding: 14px; z-index: 70; }
.tools-search { border: 1px solid var(--line-strong); border-radius: 10px; padding: 9px 12px; font-size: 14px; outline: none; }
.tools-search:focus { border-color: var(--signal); }
.tools-scroll { overflow: auto; display: flex; flex-direction: column; gap: 12px; }
.tools-group h4 { font: 700 12px/1 var(--font-head); color: var(--muted); margin-bottom: 6px; }
.tools-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 6px; }
.tool-item { display: flex; align-items: center; gap: 8px; padding: 8px 10px; border-radius: 10px; border: 1px solid var(--line); font-size: 13px; font-weight: 600; text-align: left; color: var(--ink); }
.tool-item:hover { background: var(--cloud); border-color: var(--line-strong); }
.tool-item.present { border-color: var(--signal); }
.tools-empty { color: var(--muted); font-size: 13px; padding: 8px; }
.saved-item { position: relative; display: flex; }
.saved-item .tool-item { flex: 1; min-width: 0; padding-right: 30px; }
.saved-item .tool-item span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.saved-x { position: absolute; top: 50%; right: 4px; transform: translateY(-50%); width: 24px; height: 24px; border-radius: 6px; color: var(--muted); font-size: 15px; display: grid; place-items: center; }
.saved-x:hover { background: var(--cloud); color: var(--ink); }
.tools-hint { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 10px; font-size: 12.5px; color: var(--muted); }
.hint-link { color: var(--signal-ink); font-weight: 700; text-decoration: underline; font-size: inherit; }
.pin-item { position: relative; display: flex; }
.pin-item .tool-item { flex: 1; min-width: 0; padding-right: 30px; }
.pin-item .tool-item span { min-width: 0; overflow-wrap: anywhere; } /* long names wrap, as before the pins */
.pin { position: absolute; top: 50%; right: 4px; transform: translateY(-50%); width: 26px; height: 26px; border-radius: 7px; display: grid; place-items: center; color: var(--muted); opacity: .45; }
.pin-item:hover .pin, .pin:focus-visible, .pin.on { opacity: 1; }
.pin.on { color: var(--signal); }
.pin:hover { background: var(--cloud); color: var(--ink); }
</style>
