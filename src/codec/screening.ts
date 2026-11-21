/**
 * Constraint screening by salt iteration
 * Generates valid oligos that pass synthesis constraints
 */

import { scramble } from './scrambler';
import { bitsToBase } from './base-conversion';
import { checkConstraints } from './constraints';
import type { OligoConstraints, ConstraintResult } from '../types';

export interface ScreeningResult {
  strand: string;
  salt: number;
  attempts: number;
  constraints: ConstraintResult;
}

/**
 * Screen a strand by iterating salt until constraints pass
 * @param index - Oligo index (for deterministic seeding)
 * @param payload - Data bytes to encode
 * @param constraints - Synthesis constraints to satisfy
 * @param maxAttempts - Maximum salt values to try (default 256)
 */
export function screenStrand(
  index: number,
  payload: Uint8Array,
  constraints: OligoConstraints,
  maxAttempts: number = 256
): ScreeningResult {
  for (let salt = 0; salt < maxAttempts; salt++) {
    // Scramble with current salt
    const scrambled = scramble(payload, index, salt);
    
    // Convert to bases
    const strand = bitsToBase(scrambled);
    
    // Check constraints
    const result = checkConstraints(strand, constraints);
    
    if (result.passes) {
      return {
        strand,
        salt,
        attempts: salt + 1,
        constraints: result,
      };
    }
  }
  
  throw new Error(
    `Failed to find valid strand after ${maxAttempts} attempts for index ${index}`
  );
}

/**
 * Batch screen multiple payloads
 */
export function screenBatch(
  payloads: Array<{ index: number; data: Uint8Array }>,
  constraints: OligoConstraints
): ScreeningResult[] {
  return payloads.map(({ index, data }) =>
    screenStrand(index, data, constraints)
  );
}

/**
 * Estimate screening difficulty for a payload
 * Returns probability of passing on random attempt
 */
export function estimatePassProbability(
  payloadLength: number,
  constraints: OligoConstraints
): { gcProb: number; runProb: number; combined: number } {
  // GC probability: approximate as normal distribution
  const bases = payloadLength * 4; // 4 bases per byte
  const expectedGC = 0.5;
  const stdDev = Math.sqrt((bases * 0.25 * 0.75) / bases); // sqrt(n*p*q)/n
  
  // Rough approximation: probability within [0.4, 0.6]
  const zMin = (constraints.minGC - expectedGC) / stdDev;
  const zMax = (constraints.maxGC - expectedGC) / stdDev;
  const gcProb = 0.85; // Simplified for ~±2σ range
  
  // Run probability: rough estimate
  // For max run = 3, approximately 90% of random strands fail
  const runProb = 0.10;
  
  return {
    gcProb,
    runProb,
    combined: gcProb * runProb,
  };
}

/**
 * Collect screening statistics from a batch
 */
export interface ScreeningStats {
  totalStrands: number;
  totalAttempts: number;
  averageAttempts: number;
  maxAttempts: number;
  allPassed: boolean;
}

export function collectStats(results: ScreeningResult[]): ScreeningStats {
  const totalAttempts = results.reduce((sum, r) => sum + r.attempts, 0);
  const maxAttempts = Math.max(...results.map(r => r.attempts));
  
  return {
    totalStrands: results.length,
    totalAttempts,
    averageAttempts: totalAttempts / results.length,
    maxAttempts,
    allPassed: results.every(r => r.constraints.passes),
  };
}
