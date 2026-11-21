/**
 * Unit tests for constraint screening
 */

import { describe, it, expect } from 'vitest';
import { screenStrand, collectStats, estimatePassProbability } from '../../src/codec/screening';
import { DEFAULT_CONSTRAINTS } from '../../src/types';

describe('Constraint Screening', () => {
  // Use relaxed constraints for testing since we're working with small payloads
  const testConstraints = {
    ...DEFAULT_CONSTRAINTS,
    payloadLength: 0, // Don't enforce length in tests
  };

  it('finds valid strand within 256 attempts', () => {
    const payload = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]);
    const result = screenStrand(0, payload, testConstraints);
    
    expect(result.constraints.passes).toBe(true);
    expect(result.salt).toBeGreaterThanOrEqual(0);
    expect(result.salt).toBeLessThan(256);
    expect(result.attempts).toBeLessThanOrEqual(256);
  });

  it('is deterministic for same index', () => {
    const payload = new Uint8Array([10, 20, 30, 40]);
    const result1 = screenStrand(42, payload, testConstraints);
    const result2 = screenStrand(42, payload, testConstraints);
    
    expect(result1.salt).toBe(result2.salt);
    expect(result1.strand).toBe(result2.strand);
  });

  it('produces different results for different indices', () => {
    const payload = new Uint8Array([10, 20, 30, 40]);
    const result1 = screenStrand(0, payload, testConstraints);
    const result2 = screenStrand(1, payload, testConstraints);
    
    // Very likely to be different (not guaranteed but extremely probable)
    expect(result1.salt !== result2.salt || result1.strand !== result2.strand).toBe(true);
  });

  it('respects custom constraints', () => {
    const payload = new Uint8Array([1, 2, 3, 4]);
    const strictConstraints = {
      ...testConstraints,
      maxRun: 2, // Stricter
    };
    
    const result = screenStrand(0, payload, strictConstraints);
    
    expect(result.constraints.maxRun).toBeLessThanOrEqual(2);
  });

  it('collects accurate statistics', () => {
    const results = [
      { strand: 'ACGT', salt: 5, attempts: 6, constraints: { passes: true, gcContent: 0.5, maxRun: 1, length: 4, violations: [] } },
      { strand: 'TGCA', salt: 10, attempts: 11, constraints: { passes: true, gcContent: 0.5, maxRun: 1, length: 4, violations: [] } },
      { strand: 'CGTA', salt: 2, attempts: 3, constraints: { passes: true, gcContent: 0.5, maxRun: 1, length: 4, violations: [] } },
    ];
    
    const stats = collectStats(results);
    
    expect(stats.totalStrands).toBe(3);
    expect(stats.totalAttempts).toBe(20); // 6 + 11 + 3
    expect(stats.averageAttempts).toBeCloseTo(6.67, 1);
    expect(stats.maxAttempts).toBe(11);
    expect(stats.allPassed).toBe(true);
  });

  it('estimates reasonable pass probability', () => {
    const estimate = estimatePassProbability(32, DEFAULT_CONSTRAINTS);
    
    expect(estimate.combined).toBeGreaterThan(0);
    expect(estimate.combined).toBeLessThan(1);
    // Should be in ballpark of ~8-12%
    expect(estimate.combined).toBeGreaterThan(0.05);
    expect(estimate.combined).toBeLessThan(0.20);
  });

  it('handles small payloads', () => {
    const tiny = new Uint8Array([42]);
    const result = screenStrand(0, tiny, testConstraints);
    
    expect(result.constraints.passes).toBe(true);
    expect(result.strand.length).toBe(4); // 1 byte = 4 bases
  });
});
