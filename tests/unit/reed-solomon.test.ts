/**
 * Unit tests for Reed-Solomon codec
 */

import { describe, it, expect } from 'vitest';
import { encodeRS, decodeRS, verifyRS } from '../../src/ecc/reed-solomon';
import { RS_HARD_MODE, RS_STANDARD_MODE } from '../../src/types';

describe('Reed-Solomon Codec', () => {
  describe('Basic Encoding', () => {
    it('encodes data to correct length', () => {
      const data = new Uint8Array(111);
      for (let i = 0; i < data.length; i++) data[i] = i % 256;
      
      const codeword = encodeRS(data, RS_HARD_MODE);
      
      expect(codeword.symbols.length).toBe(255);
      expect(codeword.isSystematic).toBe(true);
    });

    it('preserves data in systematic encoding', () => {
      const data = new Uint8Array(111);
      for (let i = 0; i < data.length; i++) data[i] = i % 256;
      
      const codeword = encodeRS(data, RS_HARD_MODE);
      
      // First k symbols should be data
      const extractedData = codeword.symbols.slice(0, 111);
      expect(extractedData).toEqual(data);
    });

    it('throws on wrong data length', () => {
      const data = new Uint8Array(100); // Wrong length
      expect(() => encodeRS(data, RS_HARD_MODE)).toThrow();
    });
  });

  describe('Zero Errors - Pass Through', () => {
    it('decodes error-free codeword', () => {
      const data = new Uint8Array(111);
      for (let i = 0; i < data.length; i++) data[i] = (i * 7) % 256;
      
      const codeword = encodeRS(data, RS_HARD_MODE);
      const result = decodeRS(codeword.symbols, [], RS_HARD_MODE);
      
      expect(result.success).toBe(true);
      expect(result.data).toEqual(data);
      expect(result.errorsDetected).toBe(0);
    });

    it('verifies valid codeword', () => {
      const data = new Uint8Array(111);
      data.fill(42);
      
      const codeword = encodeRS(data, RS_HARD_MODE);
      expect(verifyRS(codeword.symbols, RS_HARD_MODE)).toBe(true);
    });

    it('detects corrupted codeword', () => {
      const data = new Uint8Array(111);
      data.fill(42);
      
      const codeword = encodeRS(data, RS_HARD_MODE);
      
      // Corrupt one symbol
      codeword.symbols[50] ^= 0xff;
      
      expect(verifyRS(codeword.symbols, RS_HARD_MODE)).toBe(false);
    });
  });

  describe('Erasure Correction', () => {
    it('corrects single erasure', () => {
      const data = new Uint8Array(111);
      for (let i = 0; i < data.length; i++) data[i] = i % 256;
      
      const codeword = encodeRS(data, RS_HARD_MODE);
      const received = new Uint8Array(codeword.symbols);
      
      // Erase one symbol
      const erasurePos = 50;
      received[erasurePos] = 0;
      
      const result = decodeRS(received, [erasurePos], RS_HARD_MODE);
      
      expect(result.success).toBe(true);
      expect(result.data).toEqual(data);
      expect(result.erasuresProvided).toBe(1);
    });

    it('corrects multiple erasures', () => {
      const data = new Uint8Array(111);
      for (let i = 0; i < data.length; i++) data[i] = (i * 13) % 256;
      
      const codeword = encodeRS(data, RS_HARD_MODE);
      const received = new Uint8Array(codeword.symbols);
      
      // Erase multiple symbols
      const erasurePositions = [10, 50, 100, 150, 200];
      for (const pos of erasurePositions) {
        received[pos] = 0;
      }
      
      const result = decodeRS(received, erasurePositions, RS_HARD_MODE);
      
      expect(result.success).toBe(true);
      expect(result.erasuresProvided).toBe(5);
    });

    it('handles too many erasures gracefully', () => {
      const data = new Uint8Array(111);
      data.fill(1);
      
      const codeword = encodeRS(data, RS_HARD_MODE);
      const received = new Uint8Array(codeword.symbols);
      
      // Too many erasures (> 144)
      const erasurePositions = Array.from({ length: 150 }, (_, i) => i);
      
      const result = decodeRS(received, erasurePositions, RS_HARD_MODE);
      
      expect(result.success).toBe(false);
    });
  });

  describe('Different RS Parameters', () => {
    it('works with standard mode parameters', () => {
      const data = new Uint8Array(200);
      for (let i = 0; i < data.length; i++) data[i] = i % 256;
      
      const codeword = encodeRS(data, RS_STANDARD_MODE);
      
      expect(codeword.symbols.length).toBe(255);
      
      const result = decodeRS(codeword.symbols, [], RS_STANDARD_MODE);
      
      expect(result.success).toBe(true);
      expect(result.data).toEqual(data);
    });
  });

  describe('Property Tests', () => {
    it('round-trip: decode(encode(x)) === x for random data', () => {
      for (let trial = 0; trial < 20; trial++) {
        const data = new Uint8Array(111);
        for (let i = 0; i < data.length; i++) {
          data[i] = Math.floor(Math.random() * 256);
        }
        
        const codeword = encodeRS(data, RS_HARD_MODE);
        const result = decodeRS(codeword.symbols, [], RS_HARD_MODE);
        
        expect(result.success).toBe(true);
        expect(result.data).toEqual(data);
      }
    });

    it('corrects random erasures within capacity', () => {
      for (let trial = 0; trial < 10; trial++) {
        const data = new Uint8Array(111);
        for (let i = 0; i < data.length; i++) {
          data[i] = Math.floor(Math.random() * 256);
        }
        
        const codeword = encodeRS(data, RS_HARD_MODE);
        const received = new Uint8Array(codeword.symbols);
        
        // Random 10 erasures (well within capacity of 144)
        const numErasures = 10;
        const erasurePositions: number[] = [];
        while (erasurePositions.length < numErasures) {
          const pos = Math.floor(Math.random() * 255);
          if (!erasurePositions.includes(pos)) {
            erasurePositions.push(pos);
            received[pos] = 0;
          }
        }
        
        const result = decodeRS(received, erasurePositions, RS_HARD_MODE);
        
        expect(result.success).toBe(true);
        expect(result.data).toEqual(data);
      }
    });
  });
});
