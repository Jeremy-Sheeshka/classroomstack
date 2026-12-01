<script setup>
// Playing cards for math. "Deal": turn over 2–4 cards and work out the sum, difference or product
// before showing the answer. "Card war": two teams each turn over cards; the bigger total (or product)
// wins the round. Face cards and negative red cards (for integers) are optional.
import { ref, computed } from 'vue';
import { useWidgetState } from '../../kit/widgetState.js';
import { makeDeck, valueOf, answer, sentence, SUITS, isRed, showNumber } from '../../kit/data/cards.js';
import { playSound } from '../../kit/audio.js';
import { t, tl } from '../../kit/i18n.js';

const props = defineProps({ widget: Object });
const OPS = ['+', '−', '×'];
const RANKS = tl('widgets.cards.ranks'); // A, J, Q, K in the teacher's language
const rank = (r) => ({ 1: RANKS[0], 11: RANKS[1], 12: RANKS[2], 13: RANKS[3] }[r] || String(r));
const s = useWidgetState(props, { mode: 'deal', count: 2, op: '+', faces: false, negRed: false, deck: [], hand: [], shown: false, war: { a: [], b: [], score: [0, 0], names: ['', ''] } });
const root = ref(null);
function setMode(m) {
  s.mode = m;
  if (m === 'war') { s.count = Math.min(s.count, 2); if (s.op === '−') s.op = '+'; } else s.count = Math.max(s.count, 2);
}
const rules = computed(() => ({ negRed: s.negRed }));

function draw(n) {
  let deck = s.deck.slice();
  if (deck.length < n) deck = makeDeck({ faces: s.faces }); // reshuffle when it runs low
  const cards = deck.slice(0, n);
  s.deck = deck.slice(n);
  return cards;
}
function deal() { Object.assign(s, { hand: draw(s.count), shown: false }); playSound('pop', { volume: 0.4 }); }
const values = computed(() => s.hand.map((c) => valueOf(c, rules.value)));
const teamName = (i) => s.war.names[i] || t('widgets.cards.team', { n: i + 1 });
const warTotal = (cards) => answer(cards.map((c) => valueOf(c, rules.value)), s.op === '×' ? '×' : '+');
const warResult = computed(() => {
  if (!s.war.a.length) return '';
  const a = warTotal(s.war.a), b = warTotal(s.war.b);
  return a === b ? 'tie' : a > b ? 'a' : 'b';
});
function warRound() {
  const n = s.count > 2 ? 2 : s.count === 2 ? 2 : 1;
  const a = draw(n), b = draw(n);
  const score = s.war.score.slice();
  const ta = warTotal(a), tb = warTotal(b);
  if (ta > tb) score[0] += 1; else if (tb > ta) score[1] += 1;
  s.war = { ...s.war, a, b, score };
  playSound(ta === tb ? 'beep' : 'pop', { volume: 0.4 });
}
function resetWar() { s.war = { ...s.war, a: [], b: [], score: [0, 0] }; }
function setName(i, v) { const names = s.war.names.slice(); names[i] = v.slice(0, 24); s.war = { ...s.war, names }; }
function setRule(key, v) { s[key] = v; s.deck = []; s.hand = []; s.war = { ...s.war, a: [], b: [] }; }
const cardLabel = (c) => t('widgets.cards.card', { rank: rank(c.r), suit: t('widgets.cards.suits.' + c.s), value: showNumber(valueOf(c, rules.value)) });
</script>

<template>
  <div ref="root" class="pc">
    <div class="bar">
      <button v-for="m in ['deal', 'war']" :key="m" class="w-btn opt" :class="{ on: s.mode === m }" :aria-pressed="s.mode === m" @click="setMode(m)">{{ t('widgets.cards.modes.' + m) }}</button>
      <label class="field">{{ t('widgets.cards.count') }}
        <select v-model.number="s.count" class="w-input" :aria-label="t('widgets.cards.count')" @change="s.hand = []"><option v-for="n in (s.mode === 'war' ? [1, 2] : [2, 3, 4])" :key="n" :value="n">{{ n }}</option></select>
      </label>
      <select v-model="s.op" class="w-input" :aria-label="t('widgets.cards.op')" @change="s.shown = false"><option v-for="o in (s.mode === 'war' ? ['+', '×'] : OPS)" :key="o" :value="o">{{ t('widgets.cards.ops.' + OPS.indexOf(o)) }}</option></select>
      <label class="field"><input type="checkbox" :checked="s.faces" @change="setRule('faces', $event.target.checked)" /> {{ t('widgets.cards.faces') }}</label>
      <label class="field"><input type="checkbox" :checked="s.negRed" @change="setRule('negRed', $event.target.checked)" /> {{ t('widgets.cards.negRed') }}</label>
    </div>

    <template v-if="s.mode === 'deal'">
      <div class="table">
        <div v-for="(c, i) in s.hand" :key="i" class="card" :class="{ red: isRed(c) }" role="img" :aria-label="cardLabel(c)">
          <span class="corner">{{ rank(c.r) }}<br />{{ SUITS[c.s] }}</span>
          <span class="mid">{{ SUITS[c.s] }}</span>
          <span class="corner end">{{ rank(c.r) }}<br />{{ SUITS[c.s] }}</span>
        </div>
        <div v-if="!s.hand.length" class="w-muted empty">{{ t('widgets.cards.dealHelp') }}</div>
      </div>
      <div class="answer" aria-live="polite">{{ s.hand.length && s.shown ? sentence(values, s.op) : s.hand.length ? t('widgets.cards.thinkFirst') : '' }}</div>
      <div class="w-row">
        <button class="w-btn primary" @click="deal">{{ s.hand.length ? t('widgets.cards.dealAgain') : t('widgets.cards.deal') }}</button>
        <button class="w-btn" :disabled="!s.hand.length || s.shown" @click="s.shown = true">{{ t('widgets.cards.show') }}</button>
        <span class="w-muted">{{ t('widgets.cards.left', { n: s.deck.length }) }}</span>
      </div>
    </template>

    <template v-else>
      <div class="war">
        <div v-for="(side, i) in ['a', 'b']" :key="side" class="side" :class="{ win: warResult === side }">
          <input v-keep-typing class="name" :value="s.war.names[i]" :placeholder="t('widgets.cards.team', { n: i + 1 })" :aria-label="t('widgets.cards.teamName', { n: i + 1 })" @change="setName(i, $event.target.value)" />
          <div class="hand">
            <div v-for="(c, k) in s.war[side]" :key="k" class="card small" :class="{ red: isRed(c) }" role="img" :aria-label="cardLabel(c)">
              <span class="corner">{{ rank(c.r) }}<br />{{ SUITS[c.s] }}</span><span class="mid">{{ SUITS[c.s] }}</span>
            </div>
          </div>
          <div class="total">{{ s.war[side].length ? showNumber(warTotal(s.war[side])) : '' }}</div>
          <div class="score">{{ s.war.score[i] }}</div>
        </div>
      </div>
      <div class="answer" aria-live="polite">{{ warResult === 'tie' ? t('widgets.cards.tie') : warResult ? t('widgets.cards.wins', { team: teamName(warResult === 'a' ? 0 : 1) }) : t('widgets.cards.warHelp') }}</div>
      <div class="w-row">
        <button class="w-btn primary" @click="warRound">{{ t('widgets.cards.flip') }}</button>
        <button class="w-btn" @click="resetWar">{{ t('widgets.common.newGame') }}</button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.pc { width: 100%; height: 100%; display: flex; flex-direction: column; align-items: center; gap: 1.4cqmin; padding: 1.8cqmin; }
.bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 1cqmin; flex: none; }
.bar .w-btn, .bar .w-input { font-size: clamp(10px, 2.8cqmin, 16px); min-height: 2em; padding: .25em .55em; }
.opt.on { background: var(--ink); color: #fff; border-color: var(--ink); }
.field { display: flex; align-items: center; gap: .4em; font: 600 clamp(10px, 2.8cqmin, 16px)/1 var(--font); color: var(--muted); }
.table { flex: 1 1 0; min-height: 0; width: 100%; display: flex; align-items: center; justify-content: center; gap: 2.4cqmin; }
.card { position: relative; height: min(100%, 44cqh); aspect-ratio: 5 / 7; border-radius: 1.4cqmin; background: #fff; border: 1px solid #C9D1E0; box-shadow: 0 .6cqmin 1.4cqmin rgba(0, 0, 0, .15); color: #131722; display: grid; place-items: center; container-type: size; }
.card.red { color: #C21F14; }
.corner { position: absolute; top: 5%; left: 7%; font: 800 13cqh/1 var(--font-head); text-align: center; }
.corner.end { top: auto; left: auto; bottom: 5%; right: 7%; transform: rotate(180deg); }
.mid { font-size: 42cqh; line-height: 1; }
.empty { text-align: center; }
.answer { flex: none; min-height: 1.3em; font: 800 clamp(13px, 5.4cqmin, 40px)/1.2 var(--font-head); color: var(--ink); text-align: center; }
.w-row .w-btn { font-size: clamp(10px, 3cqmin, 17px); }
.war { flex: 1 1 0; min-height: 0; width: 100%; display: flex; gap: 3cqmin; }
.side { flex: 1; min-width: 0; display: flex; flex-direction: column; align-items: center; gap: 1cqmin; padding: 1.2cqmin; border-radius: 1.6cqmin; border: 3px solid transparent; }
.side.win { border-color: var(--green); background: var(--green-soft); }
.name { width: 100%; border: none; background: none; text-align: center; font: 800 clamp(11px, 3.8cqmin, 24px)/1.2 var(--font-head); color: var(--ink); }
.hand { flex: 1 1 0; min-height: 0; display: flex; gap: 1.4cqmin; align-items: center; }
.card.small { height: min(100%, 30cqh); }
.total { font: 800 clamp(12px, 4.4cqmin, 30px)/1 var(--font-head); color: var(--ink); min-height: 1em; }
.score { font: 800 clamp(14px, 6cqmin, 44px)/1 var(--font-head); color: var(--signal-ink); }
</style>
