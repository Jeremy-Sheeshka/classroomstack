import { describe, it, expect } from 'vitest';
import { lines } from './lines.js';

describe('lines', () => {
  it('keeps each line whole, commas included', () => {
    expect(lines('Sharpen two pencils, then sit\n\n  Read,  quietly \nsharpen two pencils, then sit')).toEqual(['Sharpen two pencils, then sit', 'Read, quietly']);
  });
  it('stops at the limit', () => { expect(lines('a\nb\nc', { max: 2 })).toEqual(['a', 'b']); });
});
