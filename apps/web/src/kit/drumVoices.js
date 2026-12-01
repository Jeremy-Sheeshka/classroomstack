// Drum sounds for the drum pad, synthesised like every other sound in the app (no recordings to
// license or download). Each voice takes an AudioContext and a start time, and optionally the node to
// play into and a loudness (the built-in music plays them through its own volume).
let noise = null;
function noiseBuffer(ac) {
  if (noise && noise.sampleRate === ac.sampleRate) return noise;
  noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return noise;
}
function fade(ac, t, peak, dur, out) {
  const g = ac.createGain();
  g.gain.setValueAtTime(Math.max(peak, 0.0002), t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  g.connect(out || ac.destination);
  return g;
}
/** A pitched thump that falls from one note to another (kick, toms). */
function thump(ac, t, from, to, dur, gain, type = 'sine', out = null) {
  const o = ac.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(to, t + dur);
  o.connect(fade(ac, t, gain, dur, out));
  o.start(t);
  o.stop(t + dur + 0.05);
}
/** Filtered noise (snare, hats, claps, cymbals). */
function hiss(ac, t, dur, filter, freq, gain, out = null) {
  const src = ac.createBufferSource();
  src.buffer = noiseBuffer(ac);
  const f = ac.createBiquadFilter();
  f.type = filter;
  f.frequency.setValueAtTime(freq, t);
  src.connect(f).connect(fade(ac, t, gain, dur, out));
  src.start(t);
  src.stop(t + dur + 0.05);
}

export const DRUM_PADS = [
  { id: 'kick', key: '1', colour: '#2B5CE6', play: (ac, t, out, v = 1) => thump(ac, t, 150, 45, 0.35, 0.9 * v, 'sine', out) },
  { id: 'snare', key: '2', colour: '#E13A8A', play: (ac, t, out, v = 1) => { hiss(ac, t, 0.18, 'highpass', 1500, 0.5 * v, out); thump(ac, t, 220, 160, 0.1, 0.25 * v, 'triangle', out); } },
  { id: 'hihat', key: '3', colour: '#E0A106', play: (ac, t, out, v = 1) => hiss(ac, t, 0.05, 'highpass', 7000, 0.35 * v, out) },
  { id: 'clap', key: '4', colour: '#E8611B', play: (ac, t, out, v = 1) => [0, 0.012, 0.024].forEach((d) => hiss(ac, t + d, 0.09, 'bandpass', 1200, 0.45 * v, out)) },
  { id: 'tomHigh', key: '5', colour: '#12A05A', play: (ac, t, out, v = 1) => thump(ac, t, 260, 150, 0.25, 0.6 * v, 'sine', out) },
  { id: 'tomLow', key: '6', colour: '#0E9E9A', play: (ac, t, out, v = 1) => thump(ac, t, 140, 80, 0.32, 0.7 * v, 'sine', out) },
  { id: 'cowbell', key: '7', colour: '#8A3FE0', play: (ac, t, out, v = 1) => [540, 800].forEach((f) => thump(ac, t, f, f * 0.98, 0.3, 0.12 * v, 'square', out)) },
  { id: 'cymbal', key: '8', colour: '#5B4BE0', play: (ac, t, out, v = 1) => hiss(ac, t, 1.2, 'highpass', 5000, 0.3 * v, out) },
];
