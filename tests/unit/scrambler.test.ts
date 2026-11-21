/**
 * Unit tests for scrambler
 */

import { describe, it, expect } from 'vitest';
import { scramble, descramble, verifyScrambler } from '../../src/codec/scrambler';

describe('Scrambler', () => {
  it('produces different output than input', () => {
    const data = new Uint8Array([1, 2, 3, 4, 5]);
    const scrambled = scramble(data, 0, 0);
    
    // Should be different
    expect(scrambled).not.toEqual(data);
  });

  it('is deterministic for same index and salt', () => {
    const data = new Uint8Array([1, 2, 3, 4, 5]);
    const s1 = scramble(data, 42, 7);
    const s2 = scramble(data, 42, 7);
    
    expect(s1).toEqual(s2);
  });

  it('produces different output for different salt', () => {
    const data = new Uint8Array([1, 2, 3, 4, 5]);
    const s1 = scramble(data, 0, 0);
    const s2 = scramble(data, 0, 1);
    
    expect(s1).not.toEqual(s2);
  });

  it('produces different output for different index', () => {
    const data = new Uint8Array([1, 2, 3, 4, 5]);
    const s1 = scramble(data, 0, 0);
    const s2 = scramble(data, 1, 0);
    
    expect(s1).not.toEqual(s2);
  });

  it('descramble reverses scramble', () => {
    const data = new Uint8Array([10, 20, 30, 40, 50]);
    const index = 5;
    const salt = 13;
    
    const scrambled = scramble(data, index, salt);
    const recovered = descramble(scrambled, index, salt);
    
    expect(recovered).toEqual(data);
  });

  it('verification passes for self-inverse property', () => {
    const data = new Uint8Array([100, 200, 50, 75]);
    expect(verifyScrambler(data, 10, 20)).toBe(true);
  });

  it('handles empty data', () => {
    const empty = new Uint8Array([]);
    const scrambled = scramble(empty, 0, 0);
    expect(scrambled.length).toBe(0);
  });

  it('property: round-trip for random data', () => {
    for (let trial = 0; trial < 50; trial++) {
      const data = new Uint8Array(32);
      for (let i = 0; i < data.length; i++) {
        data[i] = Math.floor(Math.random() * 256);
      }
      
      const index = Math.floor(Math.random() * 1000);
      const salt = Math.floor(Math.random() * 256);
      
      const scrambled = scramble(data, index, salt);
      const recovered = descramble(scrambled, index, salt);
      
      expect(recovered).toEqual(data);
    }
  });
});
