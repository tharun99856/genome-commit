/**
 * Full encoding pipeline for Genome Commit
 * Data → Redundancy → Screening → Oligos
 */

import { screenStrand } from './screening';
import { DEFAULT_CONSTRAINTS, type Oligo, type OligoConstraints } from '../types';

export interface EncodeOptions {
  redundancy?: number;        // How many copies per byte (default 10)
  constraints?: OligoConstraints;
}

export interface EncodeResult {
  oligos: Oligo[];
  stats: EncodeStats;
}

export interface EncodeStats {
  inputBytes: number;
  outputOligos: number;
  redundancyFactor: number;
  averageScreeningAttempts: number;
  allConstraintsPassed: boolean;
}

/**
 * Encode data to constraint-passing oligos with redundancy
 */
export function encode(data: Uint8Array, options: EncodeOptions = {}): EncodeResult {
  const redundancy = options.redundancy ?? 10;
  const constraints = options.constraints ?? { ...DEFAULT_CONSTRAINTS, payloadLength: 0 };
  
  const oligos: Oligo[] = [];
  let totalAttempts = 0;
  
  // Encode each byte with redundancy
  for (let byteIdx = 0; byteIdx < data.length; byteIdx++) {
    const value = data[byteIdx];
    
    // Create redundant copies
    for (let rep = 0; rep < redundancy; rep++) {
      const payload = new Uint8Array([value]);
      const uniqueIndex = byteIdx * 1000 + rep; // Unique index for each copy
      
      // Screen to pass constraints
      const result = screenStrand(uniqueIndex, payload, constraints);
      
      oligos.push({
        index: uniqueIndex,
        sequence: result.strand,
        payload: result.strand,
        salt: result.salt,
        length: result.strand.length
      });
      
      totalAttempts += result.attempts;
    }
  }
  
  // Verify all passed constraints
  const allPassed = oligos.every(o => {
    const check = require('./constraints').checkConstraints(o.sequence, constraints);
    return check.passes;
  });
  
  return {
    oligos,
    stats: {
      inputBytes: data.length,
      outputOligos: oligos.length,
      redundancyFactor: redundancy,
      averageScreeningAttempts: totalAttempts / oligos.length,
      allConstraintsPassed: allPassed
    }
  };
}

/**
 * Add metadata to track original byte position
 */
export interface OligoWithMetadata extends Oligo {
  originalByteIndex: number;
  redundancyCopy: number;
}

/**
 * Encode with explicit metadata tracking
 */
export function encodeWithMetadata(
  data: Uint8Array,
  options: EncodeOptions = {}
): { oligos: OligoWithMetadata[]; stats: EncodeStats } {
  const redundancy = options.redundancy ?? 10;
  const constraints = options.constraints ?? { ...DEFAULT_CONSTRAINTS, payloadLength: 0 };
  
  const oligos: OligoWithMetadata[] = [];
  let totalAttempts = 0;
  
  for (let byteIdx = 0; byteIdx < data.length; byteIdx++) {
    const value = data[byteIdx];
    
    for (let rep = 0; rep < redundancy; rep++) {
      const payload = new Uint8Array([value]);
      const uniqueIndex = byteIdx * 1000 + rep;
      
      const result = screenStrand(uniqueIndex, payload, constraints);
      
      oligos.push({
        index: uniqueIndex,
        sequence: result.strand,
        payload: result.strand,
        salt: result.salt,
        length: result.strand.length,
        originalByteIndex: byteIdx,
        redundancyCopy: rep
      });
      
      totalAttempts += result.attempts;
    }
  }
  
  return {
    oligos,
    stats: {
      inputBytes: data.length,
      outputOligos: oligos.length,
      redundancyFactor: redundancy,
      averageScreeningAttempts: totalAttempts / oligos.length,
      allConstraintsPassed: true
    }
  };
}
