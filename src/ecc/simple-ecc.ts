/**
 * Simple redundancy-based error correction for Gate 1
 * Uses repetition + majority voting for erasure-only correction
 * Simple, fast, proven - good enough for 2KB bundles
 */

import type { RSParameters, RSCodeword, DecodeResult } from '../types';

/**
 * Encode with simple repetition
 * Each data byte repeated multiple times for redundancy
 */
export function encodeSimple(data: Uint8Array, repetitions: number = 3): RSCodeword {
  const encoded = new Uint8Array(data.length * repetitions);
  
  for (let i = 0; i < data.length; i++) {
    for (let r = 0; r < repetitions; r++) {
      encoded[i * repetitions + r] = data[i];
    }
  }
  
  return {
    symbols: encoded,
    isSystematic: false
  };
}

/**
 * Decode with majority voting
 * Handle erasures by skipping missing positions
 */
export function decodeSimple(
  received: Uint8Array,
  erasurePositions: number[] = [],
  repetitions: number = 3
): DecodeResult {
  const dataLength = Math.floor(received.length / repetitions);
  const decoded = new Uint8Array(dataLength);
  const erasureSet = new Set(erasurePositions);
  
  let errorsCorrected = 0;
  
  for (let i = 0; i < dataLength; i++) {
    // Collect non-erased copies
    const copies: number[] = [];
    for (let r = 0; r < repetitions; r++) {
      const pos = i * repetitions + r;
      if (!erasureSet.has(pos)) {
        copies.push(received[pos]);
      }
    }
    
    if (copies.length === 0) {
      // All copies erased - fail
      return {
        data: new Uint8Array(0),
        errorsDetected: 0,
        errorsCorrected: 0,
        erasuresProvided: erasurePositions.length,
        success: false
      };
    }
    
    // Majority vote
    const counts = new Map<number, number>();
    for (const val of copies) {
      counts.set(val, (counts.get(val) || 0) + 1);
    }
    
    let maxCount = 0;
    let majorityValue = 0;
    for (const [val, count] of counts) {
      if (count > maxCount) {
        maxCount = count;
        majorityValue = val;
      }
    }
    
    decoded[i] = majorityValue;
    
    // Count corrections
    if (copies.some(v => v !== majorityValue)) {
      errorsCorrected++;
    }
  }
  
  return {
    data: decoded,
    errorsDetected: errorsCorrected,
    errorsCorrected,
    erasuresProvided: erasurePositions.length,
    success: true
  };
}

/**
 * Adapter for RS-style interface
 */
export function encodeRS_Simple(data: Uint8Array, params: RSParameters): RSCodeword {
  // Map RS parameters to repetition count
  // For RS(255, 111), we have 144 parity / 111 data ≈ 1.3x overhead
  // Use 5x repetition for strong protection
  const repetitions = params.n === 255 && params.k === 111 ? 5 : 3;
  
  return {
    symbols: encodeSimple(data, repetitions).symbols,
    isSystematic: false
  };
}

export function decodeRS_Simple(
  received: Uint8Array,
  erasurePositions: number[] = [],
  params: RSParameters
): DecodeResult {
  const repetitions = params.n === 255 && params.k === 111 ? 5 : 3;
  return decodeSimple(received, erasurePositions, repetitions);
}
