/**
 * Unit tests for Galois Field GF(256)
 */

import { describe, it, expect } from 'vitest';
import { GF } from '../../src/ecc/galois-field';

describe('Galois Field GF(256)', () => {
  it('adds elements (XOR)', () => {
    expect(GF.add(0, 0)).toBe(0);
    expect(GF.add(5, 5)).toBe(0); // a + a = 0
    expect(GF.add(3, 5)).toBe(6); // 011 XOR 101 = 110
  });

  it('multiplies elements', () => {
    expect(GF.multiply(0, 5)).toBe(0);
    expect(GF.multiply(5, 0)).toBe(0);
    expect(GF.multiply(1, 5)).toBe(5);
    expect(GF.multiply(5, 1)).toBe(5);
  });

  it('divides elements', () => {
    expect(GF.divide(0, 5)).toBe(0);
    expect(GF.divide(10, 1)).toBe(10);
    expect(() => GF.divide(5, 0)).toThrow();
  });

  it('computes multiplicative inverse', () => {
    for (let x = 1; x < 256; x++) {
      const inv = GF.inverse(x);
      expect(GF.multiply(x, inv)).toBe(1);
    }
  });

  it('division is inverse of multiplication', () => {
    for (let a = 1; a < 20; a++) {
      for (let b = 1; b < 20; b++) {
        const product = GF.multiply(a, b);
        expect(GF.divide(product, b)).toBe(a);
      }
    }
  });

  it('addition is self-inverse', () => {
    for (let a = 0; a < 256; a++) {
      expect(GF.add(a, a)).toBe(0);
    }
  });

  it('raises to power correctly', () => {
    expect(GF.pow(2, 0)).toBe(1);
    expect(GF.pow(2, 1)).toBe(2);
    expect(GF.pow(0, 5)).toBe(0);
    
    // α^255 = 1 in GF(256)
    for (let x = 1; x < 256; x++) {
      expect(GF.pow(x, 255)).toBe(1);
    }
  });
});
