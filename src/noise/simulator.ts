/**
 * Simulated DNA sequencing noise injection and consensus decoding
 * Models substitution errors and strand dropout
 */

import type { Oligo, NoiseParameters, NoisyRead, ConsensusResult } from '../types';

/**
 * Seeded PRNG for reproducible noise
 */
class SeededRNG {
  private state: number;

  constructor(seed: number) {
    this.state = (seed * 2654435761) >>> 0 || 1;
  }

  next(): number {
    let x = this.state;
    x ^= x << 13;
    x ^= x >> 17;
    x ^= x << 5;
    this.state = x >>> 0;
    return this.state / 0x100000000; // [0, 1)
  }
}

/**
 * Inject substitution errors into a single read
 */
function injectSubstitutions(
  sequence: string,
  rate: number,
  rng: SeededRNG
): { sequence: string; errorCount: number } {
  const bases = ['A', 'C', 'G', 'T'];
  const result: string[] = [];
  let errorCount = 0;
  
  for (const base of sequence) {
    if (rng.next() < rate) {
      // Substitute with different base
      const validBases = bases.filter(b => b !== base);
      const newBase = validBases[Math.floor(rng.next() * validBases.length)];
      result.push(newBase);
      errorCount++;
    } else {
      result.push(base);
    }
  }
  
  return { sequence: result.join(''), errorCount };
}

/**
 * Generate multiple noisy reads from original oligo
 */
function generateNoisyReads(
  oligo: Oligo,
  readsPerStrand: number,
  substitutionRate: number,
  rng: SeededRNG
): NoisyRead[] {
  const reads: NoisyRead[] = [];
  
  for (let i = 0; i < readsPerStrand; i++) {
    const { sequence, errorCount } = injectSubstitutions(
      oligo.sequence,
      substitutionRate,
      rng
    );
    
    reads.push({
      index: oligo.index,
      sequence,
      errors: [] // Could track individual error positions if needed
    });
  }
  
  return reads;
}

/**
 * Compute consensus sequence from multiple reads
 * Uses per-position majority voting
 */
export function computeConsensus(reads: NoisyRead[]): ConsensusResult {
  if (reads.length === 0) {
    return {
      sequence: '',
      confidence: [],
      corrections: 0
    };
  }
  
  const length = reads[0].sequence.length;
  const consensus: string[] = [];
  const confidence: number[] = [];
  let corrections = 0;
  
  for (let pos = 0; pos < length; pos++) {
    // Count votes for each base
    const votes = new Map<string, number>();
    
    for (const read of reads) {
      const base = read.sequence[pos];
      votes.set(base, (votes.get(base) || 0) + 1);
    }
    
    // Find majority
    let maxVotes = 0;
    let majorityBase = '';
    for (const [base, count] of votes) {
      if (count > maxVotes) {
        maxVotes = count;
        majorityBase = base;
      }
    }
    
    consensus.push(majorityBase);
    confidence.push(maxVotes / reads.length);
    
    // Count if this differs from any read (correction happened)
    if (votes.size > 1) {
      corrections++;
    }
  }
  
  return {
    sequence: consensus.join(''),
    confidence,
    corrections
  };
}

/**
 * Simulate strand dropout (whole oligos lost)
 */
function applyDropout(
  oligos: Oligo[],
  dropoutRate: number,
  rng: SeededRNG
): { surviving: Oligo[]; dropped: number[] } {
  const surviving: Oligo[] = [];
  const dropped: number[] = [];
  
  for (const oligo of oligos) {
    if (rng.next() < dropoutRate) {
      dropped.push(oligo.index);
    } else {
      surviving.push(oligo);
    }
  }
  
  return { surviving, dropped };
}

/**
 * Main noise simulation pipeline
 * 1. Apply dropout (remove whole strands)
 * 2. Generate multiple noisy reads per surviving strand
 * 3. Compute consensus for each strand
 */
export function simulateNoise(
  oligos: Oligo[],
  params: NoiseParameters
): { 
  consensus: Oligo[]; 
  droppedIndices: number[];
  stats: NoiseStats;
} {
  const rng = new SeededRNG(params.seed || Date.now());
  
  // 1. Dropout
  const { surviving, dropped } = applyDropout(oligos, params.dropoutRate, rng);
  
  // 2. Generate noisy reads
  const allReads: NoisyRead[][] = [];
  let totalSubstitutions = 0;
  
  for (const oligo of surviving) {
    const reads = generateNoisyReads(
      oligo,
      params.readsPerStrand,
      params.substitutionRate,
      rng
    );
    allReads.push(reads);
    
    // Count errors
    for (const read of reads) {
      for (let i = 0; i < read.sequence.length; i++) {
        if (read.sequence[i] !== oligo.sequence[i]) {
          totalSubstitutions++;
        }
      }
    }
  }
  
  // 3. Consensus
  const consensus: Oligo[] = [];
  let totalCorrections = 0;
  
  for (let i = 0; i < surviving.length; i++) {
    const original = surviving[i];
    const reads = allReads[i];
    const result = computeConsensus(reads);
    
    consensus.push({
      ...original,
      sequence: result.sequence
    });
    
    totalCorrections += result.corrections;
  }
  
  return {
    consensus,
    droppedIndices: dropped,
    stats: {
      originalCount: oligos.length,
      droppedCount: dropped.length,
      survivingCount: surviving.length,
      totalReads: surviving.length * params.readsPerStrand,
      substitutionsInjected: totalSubstitutions,
      positionsCorrected: totalCorrections,
      effectiveErrorRate: calculateEffectiveErrorRate(consensus, surviving),
      dropoutPercent: dropped.length / oligos.length
    }
  };
}

/**
 * Calculate residual error rate after consensus
 */
function calculateEffectiveErrorRate(consensus: Oligo[], original: Oligo[]): number {
  if (consensus.length === 0 || original.length === 0) return 0;
  
  let totalBases = 0;
  let errors = 0;
  
  for (let i = 0; i < Math.min(consensus.length, original.length); i++) {
    const consSeq = consensus[i].sequence;
    const origSeq = original[i].sequence;
    const len = Math.min(consSeq.length, origSeq.length);
    
    totalBases += len;
    for (let j = 0; j < len; j++) {
      if (consSeq[j] !== origSeq[j]) {
        errors++;
      }
    }
  }
  
  return totalBases > 0 ? errors / totalBases : 0;
}

/**
 * Noise simulation statistics
 */
export interface NoiseStats {
  originalCount: number;
  droppedCount: number;
  survivingCount: number;
  totalReads: number;
  substitutionsInjected: number;
  positionsCorrected: number;
  effectiveErrorRate: number;
  dropoutPercent: number;
}
