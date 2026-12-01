// Plays the built-in music (generate.js) with Web Audio: a scheduler that stays a little ahead of the
// clock, and a synthesised voice for each part. Everything plays into `out`, a gain the player fades.
import { makeBar, STYLES } from './generate.js';
import { DRUM_PADS } from '../drumVoices.js';
import { midiFreq } from '../instruments.js';

const DRUMS = { kick: DRUM_PADS.find((p) => p.id === 'kick'), snare: DRUM_PADS.find((p) => p.id === 'snare'), hat: DRUM_PADS.find((p) => p.id === 'hihat') };

/** An oscillator with a shaped loudness: up over `attack`, down to silence by `t + dur`. */
function osc(ac, out, { type, freq, t, dur, peak, attack = 0.01, detune = 0, filter = null }) {
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (detune && o.detune) o.detune.setValueAtTime(detune, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(dur, attack + 0.02));
  let head = o;
  if (filter) {
    const f = ac.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(filter, t);
    head = o.connect(f);
  }
  head.connect(g).connect(out);
  o.start(t);
  o.stop(t + dur + 0.05);
}

const VOICES = {
  pad: (ac, out, f, t, d, v) => { for (const c of [-5, 5]) osc(ac, out, { type: 'triangle', freq: f, t, dur: d + 1.2, peak: 0.09 * v, attack: 1.1, detune: c, filter: 1500 }); },
  bell: (ac, out, f, t, d, v) => { osc(ac, out, { type: 'sine', freq: f, t, dur: d + 0.6, peak: 0.32 * v }); osc(ac, out, { type: 'sine', freq: f * 2.76, t, dur: 0.5, peak: 0.06 * v }); },
  bass: (ac, out, f, t, d, v) => osc(ac, out, { type: 'triangle', freq: f, t, dur: d, peak: 0.5 * v, attack: 0.02, filter: 600 }),
  keys: (ac, out, f, t, d, v) => { osc(ac, out, { type: 'triangle', freq: f, t, dur: d, peak: 0.28 * v }); osc(ac, out, { type: 'sine', freq: f * 2, t, dur: d * 0.5, peak: 0.07 * v }); },
  lead: (ac, out, f, t, d, v) => osc(ac, out, { type: 'square', freq: f, t, dur: d * 1.3, peak: 0.1 * v, filter: 2400 }),
};

/** One note of a bar, at time `t` (seconds on the context's clock), `dur` seconds long. */
export function playNote(ac, out, n, t, dur) {
  if (DRUMS[n.voice]) return DRUMS[n.voice].play(ac, t, out, n.vel);
  const v = VOICES[n.voice];
  if (v) v(ac, out, midiFreq(n.midi), t, dur, n.vel);
}

/** Start a style playing into `out`. Returns { stop() }; notes already scheduled finish (the player fades them). */
export function startBuiltIn(styleId, { ac, out, seed = Math.floor(Math.random() * 1e9), lookahead = 1.5, every = 250 }) {
  const st = STYLES[styleId] || STYLES.calm;
  const spb = 60 / st.bpm;
  const barDur = spb * st.beats;
  let bar = 0;
  let next = ac.currentTime + 0.12;
  let stopped = false;
  function fill() {
    if (stopped) return;
    while (next < ac.currentTime + lookahead) {
      for (const n of makeBar(styleId, bar, seed)) playNote(ac, out, n, next + n.beat * spb, n.len * spb);
      bar++;
      next += barDur;
    }
  }
  fill();
  const timer = setInterval(fill, every);
  return { stop() { stopped = true; clearInterval(timer); }, get bars() { return bar; } };
}
