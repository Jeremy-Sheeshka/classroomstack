// The soundboard's sounds, made in the browser like every other sound in the app (nothing recorded,
// nothing to license or download). Each plays into `out` at time `t` (seconds on the context's clock),
// at loudness `v`, and says how long it lasts.
import { DRUM_PADS } from './drumVoices.js';
import { prefs } from '../data/prefs.js';
import { audioContext } from './audio.js';

const pad = (id) => DRUM_PADS.find((p) => p.id === id);
let noiseBuf = null;
function noise(ac) {
  if (noiseBuf && noiseBuf.sampleRate === ac.sampleRate) return noiseBuf;
  noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return noiseBuf;
}
function env(ac, out, t, peak, attack, dur) {
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  g.connect(out);
  return g;
}
function tone(ac, out, { t, freq, to = null, dur, peak, type = 'sine', attack = 0.01, vibrato = 0 }) {
  const o = ac.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  if (vibrato) {
    const lfo = ac.createOscillator(), depth = ac.createGain();
    lfo.frequency.setValueAtTime(vibrato, t);
    depth.gain.setValueAtTime(freq * 0.03, t);
    lfo.connect(depth).connect(o.frequency);
    lfo.start(t);
    lfo.stop(t + dur + 0.05);
  }
  o.connect(env(ac, out, t, peak, attack, dur));
  o.start(t);
  o.stop(t + dur + 0.05);
}
function burst(ac, out, { t, dur, freq, q = 1, peak, type = 'bandpass' }) {
  const src = ac.createBufferSource();
  src.buffer = noise(ac);
  const f = ac.createBiquadFilter();
  f.type = type;
  f.frequency.setValueAtTime(freq, t);
  if (f.Q) f.Q.setValueAtTime(q, t);
  src.connect(f).connect(env(ac, out, t, peak, 0.003, dur));
  src.start(t, Math.random());
  src.stop(t + dur + 0.05);
}
const brass = (ac, out, t, notes, dur, v) => notes.forEach((f) => { tone(ac, out, { t, freq: f, dur, peak: 0.09 * v, type: 'sawtooth', attack: 0.03 }); });

export const SOUNDBOARD = [
  { id: 'applause', emoji: '👏', length: 2.6, play(ac, out, t, v) {
    for (let i = 0; i < 70; i++) { const at = t + Math.random() * 2.2 * Math.sqrt(Math.random()); burst(ac, out, { t: at, dur: 0.05, freq: 1200 + Math.random() * 1400, q: 1.4, peak: 0.25 * v }); }
  } },
  { id: 'drumroll', emoji: '🥁', length: 2.4, play(ac, out, t, v) {
    let at = t;
    for (let gap = 0.09; at < t + 1.7; gap = Math.max(0.035, gap * 0.95)) { pad('snare').play(ac, at, out, 0.35 * v * (0.6 + (at - t) / 2)); at += gap; }
    pad('cymbal').play(ac, t + 1.75, out, 0.9 * v);
    pad('kick').play(ac, t + 1.75, out, 0.8 * v);
  } },
  { id: 'tada', emoji: '🎉', length: 1.8, play(ac, out, t, v) {
    brass(ac, out, t, [261.63, 329.63, 392], 0.18, v);
    brass(ac, out, t + 0.2, [329.63, 392, 523.25, 659.25], 1.4, v);
  } },
  { id: 'correct', emoji: '✅', length: 1, play(ac, out, t, v) {
    tone(ac, out, { t, freq: 1318.5, dur: 0.5, peak: 0.25 * v });
    tone(ac, out, { t: t + 0.13, freq: 1760, dur: 0.8, peak: 0.25 * v });
  } },
  { id: 'oops', emoji: '🙃', length: 1.6, play(ac, out, t, v) {
    [[392, 0], [370, 0.28], [349.2, 0.56]].forEach(([f, d]) => tone(ac, out, { t: t + d, freq: f, to: f * 0.97, dur: 0.26, peak: 0.16 * v, type: 'triangle' }));
    tone(ac, out, { t: t + 0.84, freq: 329.6, to: 300, dur: 0.75, peak: 0.16 * v, type: 'triangle', vibrato: 6 });
  } },
  { id: 'countdown', emoji: '⏲️', length: 3.6, play(ac, out, t, v) {
    [0, 1, 2].forEach((d) => tone(ac, out, { t: t + d, freq: 880, dur: 0.15, peak: 0.18 * v, type: 'square' }));
    tone(ac, out, { t: t + 3, freq: 1320, dur: 0.6, peak: 0.18 * v, type: 'square' });
  } },
  { id: 'whistle', emoji: '📯', length: 0.9, play(ac, out, t, v) {
    tone(ac, out, { t, freq: 2600, dur: 0.75, peak: 0.12 * v, vibrato: 28, attack: 0.02 });
  } },
  { id: 'magic', emoji: '✨', length: 1.6, play(ac, out, t, v) {
    [0, 2, 4, 7, 9, 12, 14, 16, 19].forEach((st, i) => tone(ac, out, { t: t + i * 0.07, freq: 1046.5 * 2 ** (st / 12), dur: 0.7, peak: 0.12 * v }));
  } },
  { id: 'boing', emoji: '🦘', length: 0.9, play(ac, out, t, v) {
    tone(ac, out, { t, freq: 180, to: 520, dur: 0.35, peak: 0.25 * v, type: 'triangle' });
    tone(ac, out, { t: t + 0.33, freq: 520, to: 160, dur: 0.45, peak: 0.2 * v, type: 'triangle' });
  } },
  { id: 'crickets', emoji: '🦗', length: 2.2, play(ac, out, t, v) {
    for (const g of [0, 0.7, 1.4]) for (let i = 0; i < 3; i++) tone(ac, out, { t: t + g + i * 0.07, freq: 4400, dur: 0.05, peak: 0.07 * v });
  } },
  { id: 'gong', emoji: '🔔', length: 4, play(ac, out, t, v) {
    [1, 1.48, 2.1, 2.9].forEach((m, i) => tone(ac, out, { t, freq: 98 * m, dur: 4 - i * 0.7, peak: (0.3 / (i + 1)) * v, attack: 0.02 }));
  } },
  { id: 'chime', emoji: '🎐', length: 2, play(ac, out, t, v) {
    [659.25, 830.61, 987.77, 1318.51].forEach((f, i) => tone(ac, out, { t: t + i * 0.16, freq: f, dur: 1.4, peak: 0.18 * v }));
  } },
];

/** One of these effects from any tool (Code lock, Hot potato…), at a volume from 0 to 1. It respects the
 *  Sounds setting, like every sound here. */
export function playEffect(id, volume = 0.8) {
  if (prefs.sounds === false) return;
  const fx = SOUNDBOARD.find((x) => x.id === id);
  const ac = audioContext();
  if (!fx || !ac) return;
  const out = ac.createGain();
  out.gain.setValueAtTime(Math.max(0.0001, volume), ac.currentTime);
  out.connect(ac.destination);
  fx.play(ac, out, ac.currentTime + 0.02, 1);
  setTimeout(() => out.disconnect(), (fx.length + 0.5) * 1000);
}
