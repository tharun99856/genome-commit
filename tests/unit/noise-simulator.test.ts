/**
 * Unit tests for noise simulator
 */

import { describe, it, expect } from 'vitest';
import { simulateNoise, computeConsensus } from '../../src/noise/simulator';
import type { Oligo, NoisyRead } from '../../src/types';

describe('Noise Simulator', () => {
  const createTestOligos = (count: number): Oligo[] => {
    return Array.from({ length: count }, (_, i) => ({
      index: i,
      sequence: 'ACGTACGTACGTACGT', // 16 bases
      payload: 'ACGTACGT',
      salt: 0,
      length: 16
    }));
  };

  describe('Consensus Voting', () => {
    it('returns perfect consensus with no errors', () => {
      const reads: NoisyRead[] = [
        { index: 0, sequence: 'ACGT', errors: [] },
        { index: 0, sequence: 'ACGT', errors: [] },
        { index: 0, sequence: 'ACGT', errors: [] }
      ];
      
      const result = computeConsensus(reads);
      
      expect(result.sequence).toBe('ACGT');
      expect(result.corrections).toBe(0);
      expect(result.confidence.every(c => c === 1.0)).toBe(true);
    });

    it('corrects minority errors via majority vote', () => {
      const reads: NoisyRead[] = [
        { index: 0, sequence: 'ACGT', errors: [] },
        { index: 0, sequence: 'ACGT', errors: [] },
        { index: 0, sequence: 'TCGT', errors: [] }, // First base wrong
        { index: 0, sequence: 'ACGT', errors: [] },
        { index: 0, sequence: 'ACGT', errors: [] }
      ];
      
      const result = computeConsensus(reads);
      
      expect(result.sequence).toBe('ACGT'); // Majority wins
      expect(result.corrections).toBeGreaterThan(0);
    });

    it('handles empty reads', () => {
      const result = computeConsensus([]);
      
      expect(result.sequence).toBe('');
      expect(result.confidence).toEqual([]);
    });
  });

  describe('Noise Injection', () => {
    it('applies dropout at correct rate', () => {
      const oligos = createTestOligos(100);
      const params = {
        substitutionRate: 0,
        dropoutRate: 0.03,
        readsPerStrand: 1,
        seed: 42
      };
      
      const result = simulateNoise(oligos, params);
      
      // Should drop ~3% (with some variance)
      const dropoutPercent = result.droppedIndices.length / oligos.length;
      expect(dropoutPercent).toBeGreaterThan(0.01);
      expect(dropoutPercent).toBeLessThan(0.10);
    });

    it('injects substitutions at correct rate', () => {
      const oligos = createTestOligos(10);
      const params = {
        substitutionRate: 0.05,
        dropoutRate: 0,
        readsPerStrand: 1,
        seed: 42
      };
      
      const result = simulateNoise(oligos, params);
      
      // Should have ~5% substitutions
      const totalBases = oligos.length * oligos[0].sequence.length;
      const errorRate = result.stats.substitutionsInjected / (totalBases * params.readsPerStrand);
      
      expect(errorRate).toBeGreaterThan(0.03);
      expect(errorRate).toBeLessThan(0.07);
    });

    it('consensus dramatically reduces error rate', () => {
      const oligos = createTestOligos(10);
      const params = {
        substitutionRate: 0.05,
        dropoutRate: 0,
        readsPerStrand: 10,
        seed: 42
      };
      
      const result = simulateNoise(oligos, params);
      
      // Effective error rate should be much lower than 5%
      expect(result.stats.effectiveErrorRate).toBeLessThan(0.01);
    });

    it('is deterministic with same seed', () => {
      const oligos = createTestOligos(10);
      const params = {
        substitutionRate: 0.05,
        dropoutRate: 0.03,
        readsPerStrand: 10,
        seed: 12345
      };
      
      const result1 = simulateNoise(oligos, params);
      const result2 = simulateNoise(oligos, params);
      
      expect(result1.droppedIndices).toEqual(result2.droppedIndices);
      expect(result1.consensus.map(o => o.sequence)).toEqual(
        result2.consensus.map(o => o.sequence)
      );
    });

    it('produces different results with different seed', () => {
      const oligos = createTestOligos(100); // More oligos for higher probability of differences
      
      const result1 = simulateNoise(oligos, {
        substitutionRate: 0.05,
        dropoutRate: 0.05, // Higher dropout rate
        readsPerStrand: 10,
        seed: 111
      });
      
      const result2 = simulateNoise(oligos, {
        substitutionRate: 0.05,
        dropoutRate: 0.05,
        readsPerStrand: 10,
        seed: 222
      });
      
      // At least one should be different (dropout or consensus)
      const dropoutDiff = JSON.stringify(result1.droppedIndices) !== JSON.stringify(result2.droppedIndices);
      const consensusDiff = result1.consensus.some((o, i) => 
        i < result2.consensus.length && o.sequence !== result2.consensus[i].sequence
      );
      
      expect(dropoutDiff || consensusDiff).toBe(true);
    });
  });

  describe('Statistics', () => {
    it('reports accurate statistics', () => {
      const oligos = createTestOligos(100);
      const params = {
        substitutionRate: 0.05,
        dropoutRate: 0.03,
        readsPerStrand: 10,
        seed: 42
      };
      
      const result = simulateNoise(oligos, params);
      
      expect(result.stats.originalCount).toBe(100);
      expect(result.stats.droppedCount + result.stats.survivingCount).toBe(100);
      expect(result.stats.totalReads).toBe(result.stats.survivingCount * 10);
      expect(result.stats.substitutionsInjected).toBeGreaterThan(0);
    });
  });
});
