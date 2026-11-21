/**
 * Simplified string-based noise simulator for UI
 */

export interface SimpleNoiseParams {
  substitutionRate: number;
  dropoutRate: number;
  readsPerStrand: number;
  seed: number;
}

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
    return this.state / 0x100000000;
  }
}

/**
 * Inject substitution errors into a single read
 */
function injectSubstitutions(
  sequence: string,
  rate: number,
  rng: SeededRNG
): string {
  const bases = ['A', 'C', 'G', 'T'];
  const result: string[] = [];
  
  for (const base of sequence) {
    if (rng.next() < rate) {
      const validBases = bases.filter(b => b !== base);
      const newBase = validBases[Math.floor(rng.next() * validBases.length)];
      result.push(newBase);
    } else {
      result.push(base);
    }
  }
  
  return result.join('');
}

/**
 * Compute consensus from multiple reads using majority voting
 */
function computeConsensus(reads: string[]): string {
  if (reads.length === 0) return '';
  
  const length = reads[0].length;
  const consensus: string[] = [];
  
  for (let pos = 0; pos < length; pos++) {
    const votes = new Map<string, number>();
    
    for (const read of reads) {
      const base = read[pos];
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
  }
  
  return consensus.join('');
}

/**
 * Simulate DNA sequencing noise on string-based strands
 */
export function simulateNoise(
  strands: string[],
  params: SimpleNoiseParams
): string[] {
  const rng = new SeededRNG(params.seed);
  
  // 1. Apply dropout
  const surviving: string[] = [];
  for (const strand of strands) {
    if (rng.next() >= params.dropoutRate) {
      surviving.push(strand);
    }
  }
  
  // 2. Generate multiple noisy reads & compute consensus
  const consensus: string[] = [];
  for (const strand of surviving) {
    const reads: string[] = [];
    
    for (let i = 0; i < params.readsPerStrand; i++) {
      const noisyRead = injectSubstitutions(strand, params.substitutionRate, rng);
      reads.push(noisyRead);
    }
    
    const consensusSeq = computeConsensus(reads);
    consensus.push(consensusSeq);
  }
  
  return consensus;
}
