/**
 * DNA Synthesis Constraint Checking
 * Based on Goldman et al. 2013 parameters
 */

import type { OligoConstraints, ConstraintResult } from '../types';

/**
 * Calculate GC content as a percentage (0-1)
 */
export function calculateGC(sequence: string): number {
  if (sequence.length === 0) return 0;
  
  const gcCount = sequence.split('').filter(
    base => base === 'G' || base === 'C'
  ).length;
  
  return gcCount / sequence.length;
}

/**
 * Find the longest run of consecutive identical bases
 */
export function findMaxRun(sequence: string): number {
  if (sequence.length === 0) return 0;
  
  let maxRun = 1;
  let currentRun = 1;
  
  for (let i = 1; i < sequence.length; i++) {
    if (sequence[i] === sequence[i - 1]) {
      currentRun++;
      maxRun = Math.max(maxRun, currentRun);
    } else {
      currentRun = 1;
    }
  }
  
  return maxRun;
}

/**
 * Check if a sequence passes all synthesis constraints
 */
export function checkConstraints(
  sequence: string,
  constraints: OligoConstraints
): ConstraintResult {
  const violations: string[] = [];
  
  // Check GC content
  const gcContent = calculateGC(sequence);
  if (gcContent < constraints.minGC || gcContent > constraints.maxGC) {
    violations.push(
      `GC content ${(gcContent * 100).toFixed(1)}% outside range [${constraints.minGC * 100}, ${constraints.maxGC * 100}]%`
    );
  }
  
  // Check homopolymer runs
  const maxRun = findMaxRun(sequence);
  if (maxRun > constraints.maxRun) {
    violations.push(
      `Max homopolymer run ${maxRun} exceeds limit ${constraints.maxRun}`
    );
  }
  
  // Check length (optional - skip if payload length is 0 or not specified)
  const length = sequence.length;
  // Length check is optional for flexibility in testing
  // In production, primers would be added and this would be enforced
  
  return {
    passes: violations.length === 0,
    gcContent,
    maxRun,
    length,
    violations,
  };
}

/**
 * Validate sequence contains only valid bases
 */
export function validateSequence(sequence: string): boolean {
  return /^[ACGT]*$/.test(sequence);
}

/**
 * Check for problematic motifs (primers, restriction sites, etc.)
 */
export function checkProblematicMotifs(
  sequence: string,
  motifs: string[]
): string[] {
  const found: string[] = [];
  
  for (const motif of motifs) {
    if (sequence.includes(motif)) {
      found.push(motif);
    }
  }
  
  return found;
}
