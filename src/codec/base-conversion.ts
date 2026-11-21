/**
 * Bit-to-Base conversion utilities
 * 2 bits per base: 00→A, 01→C, 10→G, 11→T
 */

import { DEFAULT_BIT_MAPPING, type Base } from '../types';

/**
 * Convert bytes to DNA base sequence (2 bits per base)
 */
export function bitsToBase(data: Uint8Array): string {
  const bases: Base[] = [];
  
  for (const byte of data) {
    // Extract 4 bases from each byte (8 bits = 4 * 2 bits)
    for (let i = 0; i < 4; i++) {
      const shift = 6 - (i * 2); // Start from MSB
      const bits = (byte >> shift) & 0b11;
      const bitString = bits.toString(2).padStart(2, '0') as keyof typeof DEFAULT_BIT_MAPPING;
      bases.push(DEFAULT_BIT_MAPPING[bitString]);
    }
  }
  
  return bases.join('');
}

/**
 * Convert DNA base sequence back to bytes
 */
export function baseToBits(sequence: string): Uint8Array {
  if (sequence.length % 4 !== 0) {
    throw new Error(`Sequence length must be multiple of 4, got ${sequence.length}`);
  }
  
  const bytes: number[] = [];
  
  for (let i = 0; i < sequence.length; i += 4) {
    let byte = 0;
    
    for (let j = 0; j < 4; j++) {
      const base = sequence[i + j] as Base;
      const bits = baseToTwoBits(base);
      const shift = 6 - (j * 2);
      byte |= bits << shift;
    }
    
    bytes.push(byte);
  }
  
  return new Uint8Array(bytes);
}

/**
 * Convert a single base to its 2-bit representation
 */
function baseToTwoBits(base: Base): number {
  switch (base) {
    case 'A': return 0b00;
    case 'C': return 0b01;
    case 'G': return 0b10;
    case 'T': return 0b11;
    default: throw new Error(`Invalid base: ${base}`);
  }
}

/**
 * Convert 2-bit value to base
 */
export function twoBitsToBase(bits: number): Base {
  const bitString = bits.toString(2).padStart(2, '0') as keyof typeof DEFAULT_BIT_MAPPING;
  return DEFAULT_BIT_MAPPING[bitString];
}

/**
 * Verify round-trip conversion
 */
export function verifyConversion(data: Uint8Array): boolean {
  const bases = bitsToBase(data);
  const recovered = baseToBits(bases);
  
  if (data.length !== recovered.length) return false;
  
  for (let i = 0; i < data.length; i++) {
    if (data[i] !== recovered[i]) return false;
  }
  
  return true;
}
