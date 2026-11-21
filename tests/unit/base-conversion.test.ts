/**
 * Unit tests for bit-to-base conversion
 */

import { describe, it, expect } from 'vitest';
import { bitsToBase, baseToBits, verifyConversion } from '../../src/codec/base-conversion';

describe('Base Conversion', () => {
  it('converts known bytes to expected bases', () => {
    // 0b00000000 = AAAA
    const data1 = new Uint8Array([0b00000000]);
    expect(bitsToBase(data1)).toBe('AAAA');
    
    // 0b11111111 = TTTT
    const data2 = new Uint8Array([0b11111111]);
    expect(bitsToBase(data2)).toBe('TTTT');
    
    // 0b00011011 = ACGT
    const data3 = new Uint8Array([0b00011011]);
    expect(bitsToBase(data3)).toBe('ACGT');
  });

  it('converts bases back to bits', () => {
    expect(baseToBits('AAAA')).toEqual(new Uint8Array([0b00000000]));
    expect(baseToBits('TTTT')).toEqual(new Uint8Array([0b11111111]));
    expect(baseToBits('ACGT')).toEqual(new Uint8Array([0b00011011]));
  });

  it('maintains round-trip integrity', () => {
    const testData = new Uint8Array([0, 1, 127, 128, 255, 42, 99]);
    expect(verifyConversion(testData)).toBe(true);
    
    const bases = bitsToBase(testData);
    const recovered = baseToBits(bases);
    expect(recovered).toEqual(testData);
  });

  it('handles empty input', () => {
    const empty = new Uint8Array([]);
    expect(bitsToBase(empty)).toBe('');
  });

  it('rejects invalid sequence length', () => {
    expect(() => baseToBits('ACG')).toThrow(); // Not multiple of 4
  });

  it('property: any byte array round-trips', () => {
    for (let i = 0; i < 100; i++) {
      const data = new Uint8Array(16);
      for (let j = 0; j < data.length; j++) {
        data[j] = Math.floor(Math.random() * 256);
      }
      
      const bases = bitsToBase(data);
      const recovered = baseToBits(bases);
      expect(recovered).toEqual(data);
    }
  });
});
