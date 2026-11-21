/**
 * Full decoding pipeline for Genome Commit
 * Oligos → Descramble → Vote → Data
 */

import { baseToBits } from './base-conversion';
import { descramble } from './scrambler';
import type { Oligo } from '../types';
import type { OligoWithMetadata } from './encoder';

export interface DecodeOptions {
  expectedLength?: number; // Expected output length in bytes
}

export interface DecodeResult {
  data: Uint8Array;
  stats: DecodeStats;
  success: boolean;
}

export interface DecodeStats {
  oligosReceived: number;
  bytesRecovered: number;
  averageCopiesPerByte: number;
  bytesWithMultipleCopies: number;
}

/**
 * Decode oligos back to original data
 */
export function decode(
  oligos: Oligo[],
  options: DecodeOptions = {}
): DecodeResult {
  if (oligos.length === 0) {
    return {
      data: new Uint8Array(0),
      stats: {
        oligosReceived: 0,
        bytesRecovered: 0,
        averageCopiesPerByte: 0,
        bytesWithMultipleCopies: 0
      },
      success: false
    };
  }
  
  // Group oligos by original byte index (index // 1000)
  const byteGroups = new Map<number, Oligo[]>();
  
  for (const oligo of oligos) {
    const byteIdx = Math.floor(oligo.index / 1000);
    if (!byteGroups.has(byteIdx)) {
      byteGroups.set(byteIdx, []);
    }
    byteGroups.get(byteIdx)!.push(oligo);
  }
  
  // Sort byte indices
  const sortedIndices = Array.from(byteGroups.keys()).sort((a, b) => a - b);
  
  const decoded: number[] = [];
  let bytesWithMultipleCopies = 0;
  let totalCopies = 0;
  
  for (const byteIdx of sortedIndices) {
    const copies = byteGroups.get(byteIdx)!;
    
    // Descramble and collect values
    const values: number[] = [];
    for (const copy of copies) {
      const bits = baseToBits(copy.sequence);
      const descrambled = descramble(bits, copy.index, copy.salt);
      if (descrambled.length > 0) {
        values.push(descrambled[0]);
      }
    }
    
    if (values.length === 0) {
      // No valid copies - data loss
      return {
        data: new Uint8Array(0),
        stats: {
          oligosReceived: oligos.length,
          bytesRecovered: decoded.length,
          averageCopiesPerByte: 0,
          bytesWithMultipleCopies: 0
        },
        success: false
      };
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
    totalCopies += copies.length;
    if (copies.length > 1) bytesWithMultipleCopies++;
  }
  
  return {
    data: new Uint8Array(decoded),
    stats: {
      oligosReceived: oligos.length,
      bytesRecovered: decoded.length,
      averageCopiesPerByte: totalCopies / decoded.length,
      bytesWithMultipleCopies
    },
    success: true
  };
}

/**
 * Decode with explicit metadata
 */
export function decodeWithMetadata(
  oligos: OligoWithMetadata[],
  options: DecodeOptions = {}
): DecodeResult {
  if (oligos.length === 0) {
    return {
      data: new Uint8Array(0),
      stats: {
        oligosReceived: 0,
        bytesRecovered: 0,
        averageCopiesPerByte: 0,
        bytesWithMultipleCopies: 0
      },
      success: false
    };
  }
  
  // Group by original byte index
  const byteGroups = new Map<number, OligoWithMetadata[]>();
  
  for (const oligo of oligos) {
    if (!byteGroups.has(oligo.originalByteIndex)) {
      byteGroups.set(oligo.originalByteIndex, []);
    }
    byteGroups.get(oligo.originalByteIndex)!.push(oligo);
  }
  
  const sortedIndices = Array.from(byteGroups.keys()).sort((a, b) => a - b);
  
  const decoded: number[] = [];
  let bytesWithMultipleCopies = 0;
  let totalCopies = 0;
  
  for (const byteIdx of sortedIndices) {
    const copies = byteGroups.get(byteIdx)!;
    
    const values: number[] = [];
    for (const copy of copies) {
      const bits = baseToBits(copy.sequence);
      const descrambled = descramble(bits, copy.index, copy.salt);
      if (descrambled.length > 0) {
        values.push(descrambled[0]);
      }
    }
    
    if (values.length === 0) {
      return {
        data: new Uint8Array(0),
        stats: {
          oligosReceived: oligos.length,
          bytesRecovered: decoded.length,
          averageCopiesPerByte: 0,
          bytesWithMultipleCopies: 0
        },
        success: false
      };
    }
    
    // Vote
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
    totalCopies += copies.length;
    if (copies.length > 1) bytesWithMultipleCopies++;
  }
  
  return {
    data: new Uint8Array(decoded),
    stats: {
      oligosReceived: oligos.length,
      bytesRecovered: decoded.length,
      averageCopiesPerByte: totalCopies / decoded.length,
      bytesWithMultipleCopies
    },
    success: true
  };
}
