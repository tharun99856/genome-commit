/**
 * Reed-Solomon error correction codec
 * Simplified erasure-only implementation for Gate 1
 * Fast enough for our needs (2KB bundles)
 */

import { GF } from './galois-field';
import { Polynomial } from './polynomial';
import type { RSParameters, RSCodeword, DecodeResult } from '../types';

/**
 * Generate Reed-Solomon generator polynomial
 * g(x) = (x - α^0)(x - α^1)...(x - α^(n-k-1))
 */
function generateGeneratorPolynomial(numParity: number): Polynomial {
  let gen = new Polynomial([1]);
  
  for (let i = 0; i < numParity; i++) {
    const root = GF.exp(i);
    const term = new Polynomial([1, root]);
    gen = gen.multiply(term);
  }
  
  return gen;
}

// Cache generator polynomial
const generatorCache = new Map<string, Polynomial>();

function getGenerator(numParity: number): Polynomial {
  const key = `${numParity}`;
  if (!generatorCache.has(key)) {
    generatorCache.set(key, generateGeneratorPolynomial(numParity));
  }
  return generatorCache.get(key)!;
}

/**
 * Encode data with Reed-Solomon (systematic encoding)
 * @param data - k data symbols
 * @param params - RS parameters (n, k)
 * @returns n-symbol codeword (data + parity)
 */
export function encodeRS(data: Uint8Array, params: RSParameters): RSCodeword {
  const k = params.k;
  const numParity = params.n - k;
  
  if (data.length !== k) {
    throw new Error(`Data length ${data.length} != k=${k}`);
  }
  
  // Get generator polynomial
  const generator = getGenerator(numParity);
  
  // Build message polynomial: data * x^numParity
  const messagePoly = new Polynomial(data);
  
  // Shift left by numParity positions
  const shifted = new Uint8Array(data.length + numParity);
  shifted.set(data, 0);
  const shiftedPoly = new Polynomial(shifted);
  
  // Get remainder (parity symbols)
  const { remainder } = shiftedPoly.divide(generator);
  
  // Build systematic codeword: [data | parity]
  const codeword = new Uint8Array(params.n);
  codeword.set(data, 0);
  
  // Set parity at end
  const parityStart = k;
  const rCoeffs = remainder.coefficients;
  const parityLen = Math.min(rCoeffs.length, numParity);
  for (let i = 0; i < parityLen; i++) {
    codeword[parityStart + numParity - parityLen + i] = rCoeffs[i];
  }
  
  return {
    symbols: codeword,
    isSystematic: true
  };
}

/**
 * Calculate syndromes
 * S_i = r(α^i) for i = 0 to numParity-1
 */
function calculateSyndromes(received: Uint8Array, numParity: number): Uint8Array {
  const syndromes = new Uint8Array(numParity);
  const receivedPoly = new Polynomial(received);
  
  for (let i = 0; i < numParity; i++) {
    syndromes[i] = receivedPoly.evaluate(GF.exp(i));
  }
  
  return syndromes;
}

/**
 * Check if syndromes are all zero
 */
function hasErrors(syndromes: Uint8Array): boolean {
  return syndromes.some(s => s !== 0);
}

/**
 * Simplified erasure-only decoding
 * Solve linear system for known erasure positions
 */
function correctErasures(
  received: Uint8Array,
  erasurePositions: number[],
  syndromes: Uint8Array,
  params: RSParameters
): Uint8Array {
  const corrected = new Uint8Array(received);
  const numErasures = erasurePositions.length;
  
  if (numErasures === 0) return corrected;
  if (numErasures > syndromes.length) return corrected; // Can't correct
  
  // Build Vandermonde matrix and solve
  // For each erasure position e_j, we have:
  // Sum(error_i * α^(j*e_i)) = S_j for j = 0..numErasures-1
  
  const matrix: number[][] = [];
  for (let i = 0; i < numErasures; i++) {
    const row: number[] = [];
    for (let j = 0; j < numErasures; j++) {
      const pos = erasurePositions[j];
      row.push(GF.pow(GF.exp(i), pos));
    }
    matrix.push(row);
  }
  
  // Solve using Gaussian elimination
  const augmented = matrix.map((row, i) => [...row, syndromes[i]]);
  
  // Forward elimination
  for (let i = 0; i < numErasures; i++) {
    // Find pivot
    let maxRow = i;
    for (let k = i + 1; k < numErasures; k++) {
      if (augmented[k][i] !== 0) {
        maxRow = k;
        break;
      }
    }
    
    // Swap rows
    [augmented[i], augmented[maxRow]] = [augmented[maxRow], augmented[i]];
    
    if (augmented[i][i] === 0) continue;
    
    // Eliminate column
    for (let k = i + 1; k < numErasures; k++) {
      if (augmented[k][i] === 0) continue;
      
      const factor = GF.divide(augmented[k][i], augmented[i][i]);
      for (let j = i; j <= numErasures; j++) {
        augmented[k][j] = GF.add(augmented[k][j], GF.multiply(factor, augmented[i][j]));
      }
    }
  }
  
  // Back substitution
  const errorValues = new Uint8Array(numErasures);
  for (let i = numErasures - 1; i >= 0; i--) {
    if (augmented[i][i] === 0) continue;
    
    let sum = augmented[i][numErasures];
    for (let j = i + 1; j < numErasures; j++) {
      sum = GF.add(sum, GF.multiply(augmented[i][j], errorValues[j]));
    }
    errorValues[i] = GF.divide(sum, augmented[i][i]);
  }
  
  // Apply corrections
  for (let i = 0; i < numErasures; i++) {
    corrected[erasurePositions[i]] = GF.add(corrected[erasurePositions[i]], errorValues[i]);
  }
  
  return corrected;
}

/**
 * Decode Reed-Solomon codeword (erasure-only for Gate 1)
 * @param received - n-symbol received codeword
 * @param erasurePositions - known erasure positions
 * @param params - RS parameters
 */
export function decodeRS(
  received: Uint8Array,
  erasurePositions: number[] = [],
  params: RSParameters
): DecodeResult {
  const numParity = params.n - params.k;
  
  if (received.length !== params.n) {
    return {
      data: new Uint8Array(0),
      errorsDetected: 0,
      errorsCorrected: 0,
      erasuresProvided: erasurePositions.length,
      success: false
    };
  }
  
  // Calculate syndromes
  const syndromes = calculateSyndromes(received, numParity);
  
  // If no errors and no erasures, return data
  if (!hasErrors(syndromes) && erasurePositions.length === 0) {
    return {
      data: received.slice(0, params.k),
      errorsDetected: 0,
      errorsCorrected: 0,
      erasuresProvided: 0,
      success: true
    };
  }
  
  // Check if correctable
  if (erasurePositions.length > numParity) {
    return {
      data: new Uint8Array(0),
      errorsDetected: 0,
      errorsCorrected: 0,
      erasuresProvided: erasurePositions.length,
      success: false
    };
  }
  
  // Correct erasures
  const corrected = correctErasures(received, erasurePositions, syndromes, params);
  
  // Verify correction
  const newSyndromes = calculateSyndromes(corrected, numParity);
  const success = !hasErrors(newSyndromes);
  
  return {
    data: corrected.slice(0, params.k),
    errorsDetected: hasErrors(syndromes) ? erasurePositions.length : 0,
    errorsCorrected: success ? erasurePositions.length : 0,
    erasuresProvided: erasurePositions.length,
    success
  };
}

/**
 * Verify codeword is valid (syndromes all zero)
 */
export function verifyRS(codeword: Uint8Array, params: RSParameters): boolean {
  const numParity = params.n - params.k;
  const syndromes = calculateSyndromes(codeword, numParity);
  return !hasErrors(syndromes);
}
