/**
 * Simplified codec interface for UI
 * Wraps the full encoder/decoder with a string-based interface
 */

import { encode, encodeWithMetadata as baseEncodeWithMetadata, type EncodeOptions } from './encoder';
import { decode, type DecodeOptions } from './decoder';
import { bitsToBase, baseToBits } from './base-conversion';
import { scramble, descramble } from './scrambler';
import { screenStrand } from './screening';
import { DEFAULT_CONSTRAINTS } from '../types';

export interface EncodingMetadata {
  redundancyFactor: number;
  constraintPasses: number;
  avgSaltIterations: number;
  avgGCContent: number;
  maxHomopolymerRun: number;
  encodingTimeMs?: number;
}

export interface DecodingMetadata {
  consensusAccuracy: number;
  strandsDecoded: number;
  decodingTimeMs?: number;
}

/**
 * Simple encode: Data → DNA strands (as strings)
 */
export function encodeWithMetadata(data: Uint8Array): {
  strands: string[];
  metadata: EncodingMetadata;
} {
  const redundancy = 10;
  const constraints = { ...DEFAULT_CONSTRAINTS, payloadLength: 0 };
  
  const strands: string[] = [];
  let totalSaltAttempts = 0;
  let totalGC = 0;
  let maxRun = 0;
  
  // Encode each byte with redundancy
  for (let byteIdx = 0; byteIdx < data.length; byteIdx++) {
    const value = data[byteIdx];
    
    for (let rep = 0; rep < redundancy; rep++) {
      const index = byteIdx * 1000 + rep;
      const payload = new Uint8Array([value]);
      
      // Scramble
      const scrambled = scramble(payload, index, 0);
      
      // Screen to pass constraints
      const result = screenStrand(index, payload, constraints);
      strands.push(result.strand);
      
      totalSaltAttempts += result.attempts;
      
      // Track GC and runs
      const gcCount = (result.strand.match(/[GC]/g) || []).length;
      totalGC += gcCount / result.strand.length;
      
      const runs = result.strand.match(/(.)\1*/g) || [];
      const longestRun = Math.max(...runs.map(r => r.length));
      if (longestRun > maxRun) maxRun = longestRun;
    }
  }
  
  return {
    strands,
    metadata: {
      redundancyFactor: redundancy,
      constraintPasses: strands.length,
      avgSaltIterations: totalSaltAttempts / strands.length,
      avgGCContent: totalGC / strands.length,
      maxHomopolymerRun: maxRun
    }
  };
}

/**
 * Simple decode: DNA strands → Data
 */
export function decodeWithMetadata(strands: string[]): {
  data: Uint8Array;
  metadata: DecodingMetadata;
} {
  if (strands.length === 0) {
    return {
      data: new Uint8Array(0),
      metadata: {
        consensusAccuracy: 0,
        strandsDecoded: 0
      }
    };
  }
  
  // Group strands by byte index (index // 1000)
  const byteGroups = new Map<number, string[]>();
  
  for (let i = 0; i < strands.length; i++) {
    const strand = strands[i];
    const index = i; // We'll need to extract index from strand in real implementation
    const byteIdx = Math.floor(index / 10); // With redundancy=10
    
    if (!byteGroups.has(byteIdx)) {
      byteGroups.set(byteIdx, []);
    }
    byteGroups.get(byteIdx)!.push(strand);
  }
  
  // Sort indices
  const sortedIndices = Array.from(byteGroups.keys()).sort((a, b) => a - b);
  
  const decoded: number[] = [];
  let totalAccuracy = 0;
  let totalBytes = 0;
  
  for (const byteIdx of sortedIndices) {
    const copies = byteGroups.get(byteIdx)!;
    
    // Descramble and collect values
    const values: number[] = [];
    for (let rep = 0; rep < copies.length; rep++) {
      const strand = copies[rep];
      const index = byteIdx * 1000 + rep;
      
      // Convert base → bits
      const bits = baseToBits(strand);
      
      // Descramble
      const descrambled = descramble(bits, index, 0);
      
      if (descrambled.length > 0) {
        values.push(descrambled[0]);
      }
    }
    
    if (values.length === 0) continue;
    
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
    totalAccuracy += maxCount / values.length;
    totalBytes++;
  }
  
  return {
    data: new Uint8Array(decoded),
    metadata: {
      consensusAccuracy: totalBytes > 0 ? totalAccuracy / totalBytes : 0,
      strandsDecoded: strands.length
    }
  };
}
