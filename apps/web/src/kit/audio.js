// One shared sound engine for every widget. Sounds are synthesised (no audio files to license or
// download), start only after a tap (browsers require it), and respect the Sounds setting.
import { prefs } from '../data/prefs.js';

let ctx = null;
export function audioContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

/** A single note with a soft attack and an exponential fade. */
export function tone(freq, { at = 0, dur = 0.6, type = 'sine', gain = 0.2, attack = 0.01 } = {}) {
  const ac = audioContext();
  if (!ac) return;
  const t0 = ac.currentTime + at;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export const SOUNDS = {
  chime: { label: 'Chime', play: (v) => [659.25, 830.61, 987.77, 1318.51].forEach((f, i) => tone(f, { at: i * 0.16, dur: 1.4, gain: 0.18 * v })) },
  bell: { label: 'Bell', play: (v) => [1, 2.76, 5.4].forEach((m, i) => tone(523.25 * m, { dur: 2.4 - i * 0.6, gain: (0.22 / (i + 1)) * v })) },
  beep: { label: 'Beeps', play: (v) => [0, 0.32, 0.64].forEach((at) => tone(1046.5, { at, dur: 0.2, type: 'square', gain: 0.08 * v })) },
  gong: { label: 'Gong', play: (v) => [1, 1.48, 2.1, 2.9].forEach((m, i) => tone(98 * m, { dur: 4 - i * 0.7, gain: (0.3 / (i + 1)) * v, attack: 0.02 })) },
  pop: { label: 'Pop', play: (v) => tone(660, { dur: 0.12, type: 'triangle', gain: 0.15 * v }) },
  none: { label: 'No sound', play: () => {} },
};

export function playSound(name = 'chime', { volume = 1, force = false } = {}) {
  if (!force && prefs.sounds === false) return;
  const s = SOUNDS[name] || SOUNDS.chime;
  try { s.play(Math.max(0, Math.min(1, volume))); } catch (e) { console.warn('[classroomstack] sound failed', e); }
}
