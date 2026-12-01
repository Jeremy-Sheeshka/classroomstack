// Synthesised instruments for the music tools (no recordings to license or download). Each plays one
// note at a frequency, `at` seconds from now, through the shared audio engine.
import { audioContext } from './audio.js';

function partials(freq, at, list) {
  const ac = audioContext();
  if (!ac) return;
  const t0 = ac.currentTime + at;
  for (const [mult, gain, dur, type = 'sine'] of list) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq * mult, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(ac.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  }
}
/** A mallet on a wooden bar (xylophone, melody maker). */
export const mallet = (freq, at = 0) => partials(freq, at, [[1, 0.42, 1.3], [3.98, 0.1, 0.22], [9.1, 0.04, 0.06]]);
/** A soft piano-like note (chords). */
export const piano = (freq, at = 0, dur = 1.6) => partials(freq, at, [[1, 0.22, dur, 'triangle'], [2, 0.06, dur * 0.6], [3, 0.025, dur * 0.4]]);
/** MIDI note number → frequency (60 = middle C). */
export const midiFreq = (m) => 440 * 2 ** ((m - 69) / 12);
