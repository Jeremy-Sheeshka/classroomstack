// Built-in music, made in the browser: a chord progression, a bass line, soft drums and a little
// melody, chosen bar by bar from a seeded random, so it never loops exactly but always fits. Our own
// recipes; nothing is recorded or copied. engine.js turns these notes into sound.
import { seededRandom } from '@classroomstack/core';

const PENTATONIC = [0, 2, 4, 7, 9]; // a major pentatonic scale: every note sounds good over every chord here

/**
 * Each style: tempo, beats per bar, key (MIDI number of its home note) and chords (semitones above
 * the key). calm: slow pads and a bell; focus: soft keys, a walking arpeggio and quiet drums for work
 * time; upbeat: drums, bass and bright chords for tidying up.
 */
export const STYLES = {
  calm: { bpm: 64, beats: 4, key: 62, chords: [[0, 4, 7, 11], [5, 9, 12, 16], [-3, 0, 4, 7], [5, 9, 12, 16]] },
  focus: { bpm: 74, beats: 4, key: 57, chords: [[0, 3, 7, 10], [-4, 0, 3, 7], [3, 7, 10, 14], [-2, 2, 5, 9]] },
  upbeat: { bpm: 116, beats: 4, key: 55, chords: [[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12]] },
};
export const STYLE_IDS = Object.keys(STYLES);

/** A note: which voice, when (beats from the bar's start), how long (beats), the MIDI note, how loud (0–1). */
const note = (voice, beat, len, midi, vel) => ({ voice, beat, len, midi, vel });

/** The scale notes in a range, as MIDI numbers (for melodies). */
function scaleNotes(key, lo, hi, scale = PENTATONIC) {
  const out = [];
  for (let m = lo; m <= hi; m++) if (scale.includes((((m - key) % 12) + 12) % 12)) out.push(m);
  return out;
}

/** A melody that wanders by small steps through the scale, landing on chord tones on strong beats. */
function wander(rng, pool, start, steps) {
  let i = Math.max(0, pool.indexOf(start));
  const out = [];
  for (let s = 0; s < steps; s++) {
    const move = [-2, -1, -1, 0, 1, 1, 2][Math.floor(rng() * 7)];
    i = Math.min(pool.length - 1, Math.max(0, i + move));
    out.push(pool[i]);
  }
  return out;
}

/** The notes of one bar of a style. Bar numbers count from 0; the same seed gives the same music. */
export function makeBar(styleId, bar, seed = 1) {
  const st = STYLES[styleId] || STYLES.calm;
  const rng = seededRandom((seed * 7919 + bar * 104729) >>> 0);
  const chord = st.chords[bar % st.chords.length];
  const root = st.key + chord[0];
  const notes = [];

  if (styleId === 'focus') {
    for (const b of [0, 2]) for (const c of chord) notes.push(note('keys', b, 1.6, st.key + c, 0.32));
    notes.push(note('bass', 0, 1.8, root - 12, 0.5), note('bass', 2, 1.8, root - 12 + (rng() < 0.5 ? 7 : 0), 0.42));
    const up = [...chord, chord[0] + 12].map((c) => st.key + 12 + c);
    const arp = rng() < 0.5 ? up : [...up].reverse();
    for (let k = 0; k < 8; k++) if (k % 4 !== 0 || rng() < 0.6) notes.push(note('bell', k * 0.5, 0.6, arp[k % arp.length], 0.12 + rng() * 0.06));
    for (const b of [0.5, 1.5, 2.5, 3.5]) notes.push(note('hat', b, 0.1, 0, 0.12));
    notes.push(note('kick', 0, 0.3, 0, 0.35), note('kick', 2.5, 0.3, 0, 0.25), note('snare', 1, 0.2, 0, 0.12), note('snare', 3, 0.2, 0, 0.12));
    return notes;
  }

  if (styleId === 'upbeat') {
    for (let b = 0; b < 4; b += 0.5) notes.push(note('hat', b, 0.1, 0, b % 1 ? 0.18 : 0.28));
    notes.push(note('kick', 0, 0.3, 0, 0.75), note('kick', 2, 0.3, 0, 0.7), note('snare', 1, 0.2, 0, 0.5), note('snare', 3, 0.2, 0, 0.55));
    if (rng() < 0.35) notes.push(note('kick', 3.5, 0.3, 0, 0.5));
    for (let b = 0; b < 4; b += 0.5) notes.push(note('bass', b, 0.4, root - 12 + (b === 1.5 || b === 3.5 ? 7 : 0), 0.45));
    for (const b of [0.5, 1.5, 2.5, 3.5]) for (const c of chord) notes.push(note('keys', b, 0.3, st.key + c, 0.2));
    // a two-bar phrase: the second bar answers the first, ending somewhere new
    const phrase = seededRandom((seed * 31 + Math.floor(bar / 2) * 977) >>> 0);
    const pool = scaleNotes(st.key, st.key + 12, st.key + 26);
    const line = wander(phrase, pool, st.key + 12 + chord[0], 6);
    const rhythm = [0, 0.5, 1.5, 2, 2.5, 3];
    rhythm.forEach((b, k) => {
      const m = bar % 2 === 1 && k >= 4 ? pool[Math.floor(rng() * pool.length)] : line[k];
      if (k < 4 || rng() < 0.85) notes.push(note('lead', b, 0.4, m, 0.22));
    });
    return notes;
  }

  // calm
  for (const c of chord) notes.push(note('pad', 0, 4, st.key + c, 0.26));
  notes.push(note('bass', 0, 4, root - 12, 0.3));
  const pool = scaleNotes(st.key, st.key + 12, st.key + 24);
  const line = wander(rng, pool, st.key + 12 + chord[1], 4);
  [0, 1, 2, 3].forEach((b, k) => { if (k === 0 || rng() < 0.55) notes.push(note('bell', b + (rng() < 0.25 ? 0.5 : 0), 1.8, line[k], 0.2 + rng() * 0.12)); });
  return notes;
}
