/**
 * Deterministic scrambler using index+salt seeded keystream
 * Prevents structure in data from causing constraint violations
 */

/**
 * Simple seeded PRNG (xorshift32)
 * Deterministic and fast for our purposes
 */
class SeededRNG {
  private state: number;

  constructor(seed: number) {
    // Ensure non-zero and mix the seed well
    this.state = (seed * 2654435761) >>> 0 || 1;
  }

  next(): number {
    let x = this.state;
    x ^= x << 13;
    x ^= x >> 17;
    x ^= x << 5;
    this.state = x >>> 0; // Keep as unsigned 32-bit
    return this.state;
  }

  nextByte(): number {
    return this.next() & 0xFF;
  }
}

/**
 * Scramble payload with deterministic keystream
 * @param payload - Data to scramble
 * @param index - Oligo index (part of seed)
 * @param salt - Salt value (part of seed)
 */
export function scramble(
  payload: Uint8Array,
  index: number,
  salt: number
): Uint8Array {
  const seed = (index << 8) | salt; // Combine index and salt
  const rng = new SeededRNG(seed);
  
  const scrambled = new Uint8Array(payload.length);
  
  for (let i = 0; i < payload.length; i++) {
    const keyByte = rng.nextByte();
    scrambled[i] = payload[i] ^ keyByte; // XOR with keystream
  }
  
  return scrambled;
}

/**
 * Descramble is identical to scramble (XOR is self-inverse)
 */
export function descramble(
  scrambled: Uint8Array,
  index: number,
  salt: number
): Uint8Array {
  return scramble(scrambled, index, salt);
}

/**
 * Verify scrambler is self-inverse
 */
export function verifyScrambler(data: Uint8Array, index: number, salt: number): boolean {
  const scrambled = scramble(data, index, salt);
  const recovered = descramble(scrambled, index, salt);
  
  if (data.length !== recovered.length) return false;
  
  for (let i = 0; i < data.length; i++) {
    if (data[i] !== recovered[i]) return false;
  }
  
  return true;
}
