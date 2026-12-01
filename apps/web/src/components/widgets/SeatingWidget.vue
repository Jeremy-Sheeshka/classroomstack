<script setup>
// Seating chart: desks and tables on a plan of the room, and students in seats. Tap a name, then a
// seat (it works the same with a finger, a mouse or the keyboard). Desks drag; drop one on the bin
// to remove it. Layout presets, random seats, and a printable plan.
import { ref, computed } from 'vue';
import { shuffle } from '@classroomstack/core';
import { useWidgetState } from '../../kit/widgetState.js';
import { useClassList, openClassListEditor } from '../../kit/classList.js';
import FitStage from '../../kit/FitStage.vue';
import { usePieces } from '../../kit/pieces.js';
import { t, currentLocale } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const W = 1000, H = 640, TOP = 60;
// Each kind of desk: its size, and where its seats are (centres of the name labels).
const KIND = {
  desk: { w: 120, h: 70, seats: [[60, 35]] },
  pair: { w: 232, h: 70, seats: [[58, 35], [174, 35]] },
  table4: { w: 210, h: 150, seats: [[52, 40], [158, 40], [52, 110], [158, 110]] },
  round: { w: 170, h: 170, seats: [[85, 32], [138, 85], [85, 138], [32, 85]] },
};
const s = useWidgetState(props, { desks: [], seats: {} }); // seats: desk id -> [student id | null, ...]
const roster = useClassList(props);
const stage = ref(null);
const picked = ref(null); // a student id waiting for a seat

function place(p) {
  const k = KIND[p.kind];
  return { ...p, x: Math.max(4, Math.min(W - k.w - 4, p.x)), y: Math.max(TOP, Math.min(H - k.h - 4, p.y)) };
}
const desks = usePieces(s, stage, { key: 'desks', size: (k) => KIND[k], place, onTap: (k) => addDesk(k) });
const overlaps = (a, b) => a.x < b.x + KIND[b.kind].w + 8 && b.x < a.x + KIND[a.kind].w + 8 && a.y < b.y + KIND[b.kind].h + 8 && b.y < a.y + KIND[a.kind].h + 8;
function addDesk(kind) {
  const k = KIND[kind];
  for (let y = TOP + 10; y + k.h <= H - 4; y += 20) for (let x = 20; x + k.w <= W - 20; x += 20) {
    if (!s.desks.some((o) => overlaps({ kind, x, y }, o))) { desks.set([...s.desks, desks.add(kind, x, y)]); return; }
  }
  desks.set([...s.desks, desks.add(kind, 20, TOP + 10)]);
}

function layout(name) {
  if (Object.values(s.seats).some((a) => a.some(Boolean)) && !window.confirm(t('widgets.seating.layoutConfirm'))) return;
  const out = [];
  const grid = (kind, cols, rows, gx, gy, x0, y0) => { for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) out.push(desks.add(kind, x0 + c * gx, y0 + r * gy)); };
  if (name === 'rows') grid('desk', 6, 5, 150, 105, 60, TOP + 30);
  if (name === 'pairs') grid('pair', 3, 5, 300, 105, 60, TOP + 30);
  if (name === 'groups') grid('table4', 4, 3, 240, 180, 30, TOP + 20);
  if (name === 'ushape') {
    for (let i = 0; i < 7; i++) out.push(desks.add('desk', 70 + i * 125, TOP + 20)); // across the back
    for (let i = 1; i < 5; i++) { out.push(desks.add('desk', 70, TOP + 20 + i * 105)); out.push(desks.add('desk', 70 + 6 * 125, TOP + 20 + i * 105)); }
  }
  desks.set(out);
  s.seats = {};
}

const people = computed(() => roster.present.value);
const nameOf = computed(() => Object.fromEntries(people.value.map((p) => [p.id, p.name])));
const seatsOf = (d) => { const cap = KIND[d.kind].seats.length; const a = (s.seats[d.id] || []).slice(0, cap); while (a.length < cap) a.push(null); return a; };
const seatedIds = computed(() => new Set(s.desks.flatMap((d) => seatsOf(d)).filter(Boolean)));
const unseated = computed(() => people.value.filter((p) => !seatedIds.value.has(p.id)).sort((a, b) => a.name.localeCompare(b.name, currentLocale())));

function withoutStudent(seats, id) {
  const out = {};
  for (const [k, a] of Object.entries(seats)) out[k] = a.map((x) => (x === id ? null : x));
  return out;
}
/** Tap a seat: put the picked-up student there (swapping with whoever sat there), or pick that student up. */
function tapSeat(d, i) {
  const here = seatsOf(d)[i];
  if (!picked.value) { if (here) picked.value = here; return; }
  const moving = picked.value;
  picked.value = null;
  if (here === moving) return;
  const next = Object.fromEntries(s.desks.map((x) => [x.id, seatsOf(x)]));
  const from = Object.entries(next).find(([, row]) => row.includes(moving));
  if (from) from[1][from[1].indexOf(moving)] = here || null; // swap with the student who sat here, or leave it empty
  next[d.id][i] = moving;
  s.seats = next;
}
function unseat() { if (picked.value) { s.seats = withoutStudent(s.seats, picked.value); picked.value = null; } }
function randomSeats() {
  const order = shuffle(people.value.map((p) => p.id));
  const seats = {};
  for (const d of s.desks) seats[d.id] = KIND[d.kind].seats.map(() => order.shift() || null);
  s.seats = seats;
  picked.value = null;
}

function printPlan() {
  const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const body = s.desks.map((d) => {
    const k = KIND[d.kind];
    const shape = d.kind === 'round' ? `<circle cx="${d.x + k.w / 2}" cy="${d.y + k.h / 2}" r="${k.w / 2}" fill="#f4f1e8" stroke="#555" stroke-width="2"/>` : `<rect x="${d.x}" y="${d.y}" width="${k.w}" height="${k.h}" rx="8" fill="#f4f1e8" stroke="#555" stroke-width="2"/>`;
    const names = seatsOf(d).map((id, i) => (id ? `<text x="${d.x + k.seats[i][0]}" y="${d.y + k.seats[i][1] + 6}" text-anchor="middle" font-size="16" font-family="sans-serif">${esc(nameOf.value[id] || '')}</text>` : '')).join('');
    return shape + names;
  }).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%"><rect x="300" y="8" width="400" height="34" rx="6" fill="#ddd"/><text x="500" y="31" text-anchor="middle" font-size="18" font-family="sans-serif">${esc(t('widgets.seating.front'))}</text>${body}</svg>`;
  const win = window.open('', '_blank', 'noopener=no');
  if (!win) return;
  win.document.write(`<!doctype html><meta charset="utf-8"><title>${esc(t('widgets.seating.printTitle'))}</title><style>@page{size:landscape;margin:12mm}body{margin:0}</style>${svg}`);
  win.document.close();
  win.focus();
  win.print();
}
const drag = desks.drag;
</script>

<template>
  <div class="seat">
    <div v-if="!people.length" class="w-fill">
      <div class="w-muted">{{ t('widgets.seating.noStudents') }}</div>
      <button class="w-btn primary" @click="openClassListEditor(roster.info.value.classId, roster.info.value.className)">{{ t('widgets.seating.addStudents') }}</button>
    </div>
    <template v-else>
      <div class="bar">
        <label class="field">{{ t('widgets.seating.layout') }}
          <select class="w-input" :aria-label="t('widgets.seating.layout')" @change="layout($event.target.value); $event.target.value = ''">
            <option value="">…</option>
            <option v-for="l in ['rows', 'pairs', 'groups', 'ushape']" :key="l" :value="l">{{ t('widgets.seating.layouts.' + l) }}</option>
          </select>
        </label>
        <button v-for="k in Object.keys(KIND)" :key="k" class="w-btn" :aria-label="t('widgets.seating.addLabel', { kind: t('widgets.seating.add.' + k) })" @pointerdown="desks.fromTray($event, k)" @keydown.enter.prevent="addDesk(k)">+ {{ t('widgets.seating.add.' + k) }}</button>
        <button class="w-btn primary" :disabled="!s.desks.length" @click="randomSeats">{{ t('widgets.seating.random') }}</button>
        <button class="w-btn" :disabled="!seatedIds.size" @click="s.seats = {}">{{ t('widgets.seating.clear') }}</button>
        <button class="w-btn" :disabled="!s.desks.length" @click="printPlan">{{ t('widgets.seating.print') }}</button>
      </div>
      <div class="body">
        <div class="stage">
          <FitStage ref="stage" :width="W" :height="H">
            <svg :width="W" :height="H" class="room">
              <rect width="1000" height="640" fill="#FAFAF7" />
              <rect x="300" y="8" width="400" height="34" rx="6" fill="#E3E6EC" />
              <text x="500" y="31" text-anchor="middle" class="front">{{ t('widgets.seating.front') }}</text>
              <g v-for="d in s.desks" :key="d.id" :transform="`translate(${d.x} ${d.y})`" class="desk" :class="{ lifted: drag && drag.id === d.id }" :data-desk="d.id">
                <circle v-if="d.kind === 'round'" :cx="KIND.round.w / 2" :cy="KIND.round.h / 2" :r="KIND.round.w / 2" class="top" @pointerdown="desks.pick($event, d)" />
                <rect v-else :width="KIND[d.kind].w" :height="KIND[d.kind].h" rx="10" class="top" @pointerdown="desks.pick($event, d)" />
                <g v-for="(id, i) in seatsOf(d)" :key="i" class="seat-slot" :class="{ filled: id, picked: id && id === picked }" role="button" tabindex="0"
                  :aria-label="t('widgets.seating.seat', { n: i + 1, name: id ? nameOf[id] : t('widgets.seating.emptySeat') })"
                  @click.stop="tapSeat(d, i)" @keydown.enter.prevent="tapSeat(d, i)" @keydown.space.prevent="tapSeat(d, i)">
                  <rect :x="KIND[d.kind].seats[i][0] - 52" :y="KIND[d.kind].seats[i][1] - 15" width="104" height="30" rx="7" />
                  <text :x="KIND[d.kind].seats[i][0]" :y="KIND[d.kind].seats[i][1] + 6" text-anchor="middle">{{ id ? nameOf[id] : '+' }}</text>
                </g>
              </g>
              <g class="bin" data-trash :aria-label="t('widgets.seating.bin')"><rect x="8" y="582" width="110" height="50" rx="10" /><text x="63" y="614" text-anchor="middle">🗑</text></g>
            </svg>
            <svg v-if="drag" class="ghost" :width="KIND[drag.kind].w" :height="KIND[drag.kind].h" :style="{ left: drag.x + 'px', top: drag.y + 'px' }">
              <circle v-if="drag.kind === 'round'" :cx="KIND.round.w / 2" :cy="KIND.round.h / 2" :r="KIND.round.w / 2 - 1" class="top" />
              <rect v-else :width="KIND[drag.kind].w" :height="KIND[drag.kind].h" rx="10" class="top" />
            </svg>
          </FitStage>
        </div>
        <aside class="list" :class="{ dropping: picked }" @click.self="unseat">
          <div class="w-muted small" aria-live="polite">{{ picked ? t('widgets.seating.pickedUp', { name: nameOf[picked] }) : unseated.length ? t('widgets.seating.unseated', { n: unseated.length }) : t('widgets.seating.everyone') }}</div>
          <button v-if="picked && seatedIds.has(picked)" class="w-btn" @click="unseat">{{ t('widgets.seating.unseat', { name: nameOf[picked] }) }}</button>
          <button v-for="p in unseated" :key="p.id" class="chip-s" :class="{ picked: picked === p.id }" :aria-pressed="picked === p.id" @click="picked = picked === p.id ? null : p.id">{{ p.name }}</button>
        </aside>
      </div>
      <div class="w-muted small">{{ t('widgets.seating.help') }}</div>
    </template>
  </div>
</template>

<style scoped>
.seat { width: 100%; height: 100%; display: flex; flex-direction: column; gap: 1.2cqmin; padding: 1.6cqmin; }
.bar { display: flex; flex-wrap: wrap; align-items: center; gap: 1cqmin; flex: none; }
.bar .w-btn, .bar .w-input { font-size: clamp(10px, 3cqmin, 17px); min-height: 2em; padding: .25em .55em; }
.field { display: flex; align-items: center; gap: .4em; font: 600 clamp(10px, 3cqmin, 17px)/1 var(--font); color: var(--muted); }
.body { flex: 1; min-height: 0; display: flex; gap: 1.4cqmin; }
.stage { flex: 1; min-width: 0; border: 1px solid var(--line); border-radius: 1cqmin; overflow: hidden; }
.room { position: absolute; left: 0; top: 0; }
.front { font: 700 18px var(--font-head); fill: #5E636B; }
.desk .top { fill: #EFE6D2; stroke: #A48C5B; stroke-width: 2; cursor: grab; }
.desk.lifted { opacity: .3; }
.seat-slot { cursor: pointer; outline: none; }
.seat-slot rect { fill: rgba(255,255,255,.7); stroke: #C9BB98; stroke-dasharray: 4 3; }
.seat-slot.filled rect { fill: #fff; stroke: #2B5CE6; stroke-dasharray: none; }
.seat-slot.picked rect { fill: #2B5CE6; }
.seat-slot.picked text { fill: #fff; }
.seat-slot:focus-visible rect { stroke-width: 3; stroke: #131722; }
.seat-slot text { font: 700 15px var(--font); fill: #131722; pointer-events: none; }
.bin rect { fill: #F3E1E1; stroke: #C77; stroke-dasharray: 5 4; }
.bin text { font-size: 24px; }
.ghost { position: absolute; pointer-events: none; opacity: .85; }
.ghost .top { fill: #EFE6D2; stroke: #A48C5B; stroke-width: 2; }
.list { width: 24%; min-width: 110px; flex: none; display: flex; flex-direction: column; gap: .8cqmin; overflow: auto; padding: 1cqmin; border-radius: 1cqmin; background: var(--cloud); }
.list.dropping { outline: 2px dashed var(--signal); }
.chip-s { text-align: left; padding: .4em .6em; border-radius: .5em; border: 1px solid var(--line-strong); background: var(--surface); font: 700 clamp(10px, 3.2cqmin, 18px)/1.2 var(--font); color: var(--ink); }
.chip-s.picked { background: var(--signal); border-color: var(--signal); color: #fff; }
.small { font-size: clamp(9px, 2.8cqmin, 15px); }
</style>
