// Every soundboard sound builds Web Audio nodes and starts them, using a stand-in context.
import { describe, it, expect } from 'vitest';
import { SOUNDBOARD } from './soundboard.js';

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

describe('soundboard', () => {
  it('has twelve sounds with their own ids', () => {
    expect(SOUNDBOARD).toHaveLength(12);
    expect(new Set(SOUNDBOARD.map((s) => s.id)).size).toBe(12);
  });
  for (const s of SOUNDBOARD) {
    it(`${s.id} makes sound within its length`, () => {
      const ac = fakeContext();
      s.play(ac, ac.destination, 0, 1);
      expect(ac.started.length).toBeGreaterThan(0);
      expect(Math.max(...ac.started)).toBeLessThanOrEqual(s.length);
    });
  }
});
