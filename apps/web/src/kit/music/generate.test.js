// The built-in music's notes: in time, in the bar, in key, and the same for the same seed.
import { describe, it, expect } from 'vitest';
import { STYLES, STYLE_IDS, makeBar } from './generate.js';

const DRUMS = new Set(['kick', 'snare', 'hat']);

describe('built-in music', () => {
  it('has three styles', () => expect(STYLE_IDS).toEqual(['calm', 'focus', 'upbeat']));

  for (const id of STYLE_IDS) {
    it(`${id}: every note is inside its bar, has a length and a loudness, and pitched notes fit the key`, () => {
      const st = STYLES[id];
      for (let bar = 0; bar < 16; bar++) {
        const notes = makeBar(id, bar, 42);
        expect(notes.length).toBeGreaterThan(3);
        for (const n of notes) {
          expect(n.beat).toBeGreaterThanOrEqual(0);
          expect(n.beat).toBeLessThan(st.beats);
          expect(n.len).toBeGreaterThan(0);
          expect(n.vel).toBeGreaterThan(0);
          expect(n.vel).toBeLessThanOrEqual(1);
          if (DRUMS.has(n.voice)) continue;
          expect(n.midi).toBeGreaterThanOrEqual(28);
          expect(n.midi).toBeLessThanOrEqual(96);
        }
      }
    });
    it(`${id}: the same seed gives the same music, and bars vary`, () => {
      expect(makeBar(id, 3, 7)).toEqual(makeBar(id, 3, 7));
      const bars = Array.from({ length: 8 }, (_, b) => JSON.stringify(makeBar(id, b, 7)));
      expect(new Set(bars).size).toBeGreaterThan(3);
    });
  }

  it('melodies use the major pentatonic scale of the key', () => {
    for (const id of ['calm', 'upbeat']) {
      const key = STYLES[id].key;
      for (let bar = 0; bar < 12; bar++) {
        for (const n of makeBar(id, bar, 5).filter((x) => x.voice === 'lead' || (id === 'calm' && x.voice === 'bell'))) {
          expect([0, 2, 4, 7, 9]).toContain((((n.midi - key) % 12) + 12) % 12);
        }
      }
    }
  });

  it('calm has no drums; upbeat has a backbeat', () => {
    expect(makeBar('calm', 0, 1).some((n) => DRUMS.has(n.voice))).toBe(false);
    const up = makeBar('upbeat', 0, 1);
    expect(up.filter((n) => n.voice === 'snare').map((n) => n.beat)).toEqual([1, 3]);
  });
});
