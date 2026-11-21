/**
 * Unit tests for constraint checking
 */

import { describe, it, expect } from 'vitest';
import { calculateGC, findMaxRun, checkConstraints, validateSequence } from '../../src/codec/constraints';
import { DEFAULT_CONSTRAINTS } from '../../src/types';

describe('Constraint Checking', () => {
  describe('GC Content', () => {
    it('calculates 0% for all A/T', () => {
      expect(calculateGC('ATAT')).toBe(0);
      expect(calculateGC('TTTTAAAA')).toBe(0);
    });

    it('calculates 100% for all G/C', () => {
      expect(calculateGC('GCGC')).toBe(1);
      expect(calculateGC('CCCCGGGG')).toBe(1);
    });

    it('calculates 50% for balanced', () => {
      expect(calculateGC('ACGT')).toBe(0.5);
      expect(calculateGC('ATCGATCG')).toBe(0.5);
    });

    it('handles empty sequence', () => {
      expect(calculateGC('')).toBe(0);
    });
  });

  describe('Max Run Detection', () => {
    it('detects single base runs', () => {
      expect(findMaxRun('AAAA')).toBe(4);
      expect(findMaxRun('TTTT')).toBe(4);
    });

    it('detects longest run in mixed sequence', () => {
      expect(findMaxRun('AATTTGC')).toBe(3); // TTT
      expect(findMaxRun('ACGGGGGTA')).toBe(5); // GGGGG
    });

    it('returns 1 for alternating sequence', () => {
      expect(findMaxRun('ATATATATAT')).toBe(1);
    });

    it('handles empty sequence', () => {
      expect(findMaxRun('')).toBe(0);
    });

    it('handles single base', () => {
      expect(findMaxRun('A')).toBe(1);
    });
  });

  describe('Full Constraint Checking', () => {
    it('passes for valid sequence', () => {
      // 50% GC, max run 2
      const sequence = 'ATCGATCGATCGATCG';
      const result = checkConstraints(sequence, DEFAULT_CONSTRAINTS);
      
      expect(result.passes).toBe(true);
      expect(result.violations).toHaveLength(0);
    });

    it('fails for GC too low', () => {
      // All A/T = 0% GC
      const sequence = 'ATATATATATATAT';
      const result = checkConstraints(sequence, DEFAULT_CONSTRAINTS);
      
      expect(result.passes).toBe(false);
      expect(result.violations.some(v => v.includes('GC content'))).toBe(true);
    });

    it('fails for GC too high', () => {
      // All G/C = 100% GC
      const sequence = 'GCGCGCGCGCGCGC';
      const result = checkConstraints(sequence, DEFAULT_CONSTRAINTS);
      
      expect(result.passes).toBe(false);
      expect(result.violations.some(v => v.includes('GC content'))).toBe(true);
    });

    it('fails for run too long', () => {
      // AAAAA = run of 5
      const sequence = 'ATCGAAAAATCG';
      const result = checkConstraints(sequence, DEFAULT_CONSTRAINTS);
      
      expect(result.passes).toBe(false);
      expect(result.violations.some(v => v.includes('run'))).toBe(true);
    });

    it('reports multiple violations', () => {
      // All A = 0% GC + long run
      const sequence = 'AAAAAAAAAAAA';
      const result = checkConstraints(sequence, DEFAULT_CONSTRAINTS);
      
      expect(result.passes).toBe(false);
      expect(result.violations.length).toBeGreaterThan(1);
    });
  });

  describe('Sequence Validation', () => {
    it('accepts valid ACGT sequences', () => {
      expect(validateSequence('ACGTACGT')).toBe(true);
      expect(validateSequence('')).toBe(true);
    });

    it('rejects invalid characters', () => {
      expect(validateSequence('ACGTN')).toBe(false);
      expect(validateSequence('acgt')).toBe(false); // Lowercase
      expect(validateSequence('ACGT123')).toBe(false);
    });
  });
});
