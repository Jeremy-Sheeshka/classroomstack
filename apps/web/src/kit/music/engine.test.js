// The built-in music engine schedules every part's notes ahead of the clock, into the player's output.
import { describe, it, expect, vi } from 'vitest';
import { startBuiltIn, playNote } from './engine.js';

function fakeContext() {
  const started = [];
  const param = () => ({ setValueAtTime() {}, exponentialRampToValueAtTime() {}, linearRampToValueAtTime() {} });
  const node = (extra = {}) => ({ connect(n) { return n; }, ...extra });
  return {
    started, currentTime: 0, sampleRate: 8000, destination: node(),
    createOscillator: () => node({ type: 'sine', frequency: param(), detune: param(), start: (t) => started.push(t), stop() {} }),
    createGain: () => node({ gain: param() }),
    createBiquadFilter: () => node({ type: 'lowpass', frequency: param(), Q: param() }),
    createBufferSource: () => node({ buffer: null, start: (t) => started.push(t), stop() {} }),
    createBuffer: (ch, len) => ({ sampleRate: 8000, getChannelData: () => new Float32Array(len) }),
  };
}

describe('the built-in music engine', () => {
  it('plays every voice', () => {
    const ac = fakeContext();
    for (const voice of ['pad', 'bell', 'bass', 'keys', 'lead', 'kick', 'snare', 'hat']) playNote(ac, ac.createGain(), { voice, beat: 0, len: 1, midi: 60, vel: 0.5 }, 1, 0.5);
    expect(ac.started.length).toBeGreaterThanOrEqual(8);
  });
  it('keeps a little ahead of the clock, and stops scheduling when stopped', () => {
    vi.useFakeTimers();
    const ac = fakeContext();
    for (const style of ['calm', 'focus', 'upbeat']) {
      const before = ac.started.length;
      const m = startBuiltIn(style, { ac, out: ac.createGain(), seed: 3, lookahead: 2 });
      expect(ac.started.length).toBeGreaterThan(before);
      expect(Math.max(...ac.started)).toBeLessThan(ac.currentTime + 2 + 4);
      const bars = m.bars;
      ac.currentTime += 10;
      vi.advanceTimersByTime(300);
      expect(m.bars).toBeGreaterThan(bars);
      m.stop();
      const after = m.bars;
      ac.currentTime += 10;
      vi.advanceTimersByTime(1000);
      expect(m.bars).toBe(after);
    }
    vi.useRealTimers();
  });
});
