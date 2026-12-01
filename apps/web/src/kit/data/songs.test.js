// Xylophone songs: every built-in song reads cleanly and stays on the eight bars.
import { describe, it, expect } from 'vitest';
import { parseSong, SONGS, BARS } from './songs.js';

describe('xylophone songs', () => {
  it('reads notes, the high C and lengths', () => {
    expect(parseSong("E D/ C2 C' G1.5")).toEqual([{ bar: 2, beats: 1 }, { bar: 1, beats: 0.5 }, { bar: 0, beats: 2 }, { bar: 7, beats: 1 }, { bar: 4, beats: 1.5 }]);
    expect(parseSong('E H2 D')).toEqual([{ bar: 2, beats: 1 }, { bar: 1, beats: 1 }]);
  });
  it('every built-in song parses completely', () => {
    for (const song of SONGS) expect(parseSong(song.notes)).toHaveLength(song.notes.trim().split(/\s+/).length);
  });
  it('has eight bars from middle C to the next C', () => {
    expect(BARS).toHaveLength(8);
    expect(BARS[7].freq / BARS[0].freq).toBeCloseTo(2, 2);
  });
});
