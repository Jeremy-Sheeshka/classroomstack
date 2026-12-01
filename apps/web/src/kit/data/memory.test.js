import { describe, it, expect } from 'vitest';
import { parsePairs, PICTURE_SETS } from './memory.js';

describe('memory pairs', () => {
  it('reads "a | b" pairs and single words that match themselves', () => {
    expect(parsePairs('cat | chat\n\ndog\n7 × 8 | 56\ncat | chat')).toEqual([['cat', 'chat'], ['dog', 'dog'], ['7 × 8', '56']]);
  });
  it('keeps at most twelve pairs', () => {
    expect(parsePairs(Array.from({ length: 20 }, (_, i) => `w${i}`).join('\n'))).toHaveLength(12);
  });
  it('every picture set has twelve different pictures', () => {
    for (const set of Object.values(PICTURE_SETS)) expect(new Set(set).size).toBe(12);
  });
});
