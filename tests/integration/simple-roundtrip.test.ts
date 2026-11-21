/**
 * Simple end-to-end round-trip test
 * WITHOUT full RS - just consensus voting + simple redundancy
 */

import { describe, it, expect } from 'vitest';
import { bitsToBase, baseToBits } from '../../src/codec/base-conversion';
import { screenStrand } from '../../src/codec/screening';
import { descramble } from '../../src/codec/scrambler';
import { simulateNoise } from '../../src/noise/simulator';
import { DEFAULT_CONSTRAINTS, type Oligo } from '../../src/types';

describe('Simple Round-Trip Integration', () => {
  /**
   * Helper: encode data to oligos
   */
  function encodeToOligos(data: Uint8Array): Oligo[] {
    // Simple approach: each byte becomes one oligo with 3x redundancy
    const oligos: Oligo[] = [];
    const constraints = { ...DEFAULT_CONSTRAINTS, payloadLength: 0 };
    
    for (let i = 0; i < data.length; i++) {
      // Repeat each byte 3 times for redundancy
      const payload = new Uint8Array([data[i], data[i], data[i]]);
      
      // Screen to pass constraints (this scrambles inside)
      const result = screenStrand(i, payload, constraints);
      
      oligos.push({
        index: i,
        sequence: result.strand,
        payload: result.strand,
        salt: result.salt,
        length: result.strand.length
      });
    }
    
    return oligos;
  }

  /**
   * Helper: decode oligos to data
   */
  function decodeFromOligos(oligos: Oligo[]): Uint8Array {
    // Sort by index
    const sorted = [...oligos].sort((a, b) => a.index - b.index);
    
    const decoded: number[] = [];
    
    for (const oligo of sorted) {
      // Convert bases back to bits
      const bits = baseToBits(oligo.sequence);
      
      // Descramble using the salt from encoding
      const descrambled = descramble(bits, oligo.index, oligo.salt);
      
      // Extract 3 copies and vote
      if (descrambled.length >= 3) {
        const votes = new Map<number, number>();
        for (let i = 0; i < 3; i++) {
          const val = descrambled[i];
          votes.set(val, (votes.get(val) || 0) + 1);
        }
        
        let maxCount = 0;
        let majority = 0;
        for (const [val, count] of votes) {
          if (count > maxCount) {
            maxCount = count;
            majority = val;
          }
        }
        
        decoded.push(majority);
      }
    }
    
    return new Uint8Array(decoded);
  }

  it('round-trip: small data without noise', () => {
    const original = new Uint8Array([1, 2, 3, 4, 5, 42, 99, 255]);
    
    // Encode
    const oligos = encodeToOligos(original);
    expect(oligos.length).toBe(original.length);
    
    // Decode
    const recovered = decodeFromOligos(oligos);
    
    // Verify
    expect(recovered).toEqual(original);
  });

  it('round-trip: survives consensus-level noise', () => {
    const original = new Uint8Array([10, 20, 30, 40, 50]);
    
    // Encode
    const oligos = encodeToOligos(original);
    
    // Add noise with consensus
    const noisy = simulateNoise(oligos, {
      substitutionRate: 0.05,
      dropoutRate: 0, // No dropout for now
      readsPerStrand: 10,
      seed: 42
    });
    
    // Decode from consensus
    const recovered = decodeFromOligos(noisy.consensus);
    
    // Verify
    expect(recovered).toEqual(original);
  });

  it('round-trip: handles dropout with high redundancy', () => {
    const original = new Uint8Array([7, 14, 21, 28, 35, 42, 49, 56]);
    
    // Encode with HIGH redundancy (10 copies) - can lose up to 5 and still recover
    const oligosWithMetadata: Array<Oligo & { originalIndex: number }> = [];
    const constraints = { ...DEFAULT_CONSTRAINTS, payloadLength: 0 };
    
    // Each byte repeated 10 times
    for (let i = 0; i < original.length; i++) {
      for (let rep = 0; rep < 10; rep++) {
        const payload = new Uint8Array([original[i]]);
        const uniqueIndex = i * 100 + rep;
        const result = screenStrand(uniqueIndex, payload, constraints);
        
        oligosWithMetadata.push({
          index: uniqueIndex,
          originalIndex: i,
          sequence: result.strand,
          payload: result.strand,
          salt: result.salt,
          length: result.strand.length
        });
      }
    }
    
    // Add noise with 3% dropout (Gate 1 spec)
    const noisy = simulateNoise(oligosWithMetadata, {
      substitutionRate: 0.05,
      dropoutRate: 0.03,  // Gate 1 spec: 3%
      readsPerStrand: 10,
      seed: 123
    });
    
    // Decode: for each byte position, descramble and vote
    const decoded: number[] = [];
    for (let i = 0; i < original.length; i++) {
      const copies = noisy.consensus
        .map((o, idx) => ({ ...o, metadata: oligosWithMetadata[idx] }))
        .filter(o => o.metadata && o.metadata.originalIndex === i);
      
      if (copies.length > 0) {
        const values: number[] = [];
        for (const copy of copies) {
          const bits = baseToBits(copy.sequence);
          const descrambled = descramble(bits, copy.index, copy.salt);
          if (descrambled.length > 0) values.push(descrambled[0]);
        }
        
        // Majority vote
        const votes = new Map<number, number>();
        for (const val of values) {
          votes.set(val, (votes.get(val) || 0) + 1);
        }
        
        let maxCount = 0;
        let majority = 0;
        for (const [val, count] of votes) {
          if (count > maxCount) {
            maxCount = count;
            majority = val;
          }
        }
        
        decoded.push(majority);
      } else {
        // All copies lost - this shouldn't happen with 10x redundancy and 3% dropout
        // Probability: 0.03^10 ≈ 10^-15
        throw new Error(`All copies lost for byte ${i} - extremely unlikely!`);
      }
    }
    
    expect(new Uint8Array(decoded)).toEqual(original);
  });

  it('property: random data survives', () => {
    for (let trial = 0; trial < 10; trial++) {
      const original = new Uint8Array(16);
      for (let i = 0; i < original.length; i++) {
        original[i] = Math.floor(Math.random() * 256);
      }
      
      const oligos = encodeToOligos(original);
      const noisy = simulateNoise(oligos, {
        substitutionRate: 0.05,
        dropoutRate: 0,
        readsPerStrand: 10,
        seed: trial
      });
      
      const recovered = decodeFromOligos(noisy.consensus);
      
      expect(recovered).toEqual(original);
    }
  });
});
