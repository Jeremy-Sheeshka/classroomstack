// Every drum pad makes a sound: it builds Web Audio nodes and starts them, using a stand-in context.
import { describe, it, expect } from 'vitest';
import { DRUM_PADS } from './drumVoices.js';

function fakeContext() {
  const started = [];
  const param = () => ({ setValueAtTime() {}, exponentialRampToValueAtTime() {}, linearRampToValueAtTime() {} });
  const node = (extra = {}) => ({ connect(n) { return n; }, ...extra });
  return {
    started, currentTime: 0, sampleRate: 8000, destination: node(),
    createOscillator: () => node({ type: 'sine', frequency: param(), start: (t) => started.push(t), stop() {} }),
    createGain: () => node({ gain: param() }),
    createBiquadFilter: () => node({ type: 'lowpass', frequency: param(), Q: param() }),
    createBufferSource: () => node({ buffer: null, start: (t) => started.push(t), stop() {} }),
    createBuffer: (ch, len) => ({ sampleRate: 8000, getChannelData: () => new Float32Array(len) }),
  };
}

describe('drum pads', () => {
  it('has eight pads with keys 1 to 8', () => {
    expect(DRUM_PADS.map((p) => p.key)).toEqual(['1', '2', '3', '4', '5', '6', '7', '8']);
  });
  it.each(DRUM_PADS.map((p) => [p.id, p]))('%s plays at the time asked', (_id, pad) => {
    const ac = fakeContext();
    pad.play(ac, 2);
    expect(ac.started.length).toBeGreaterThan(0);
    expect(ac.started.every((t) => t >= 2 && t < 2.1)).toBe(true);
  });
});
