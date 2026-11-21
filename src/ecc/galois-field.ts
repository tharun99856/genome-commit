/**
 * Galois Field GF(256) arithmetic
 * Using primitive polynomial: x^8 + x^4 + x^3 + x^2 + 1 (0x11d)
 */

const FIELD_SIZE = 256;
const PRIMITIVE_POLYNOMIAL = 0x11d; // x^8 + x^4 + x^3 + x^2 + 1

/**
 * Galois Field GF(256) for Reed-Solomon
 */
export class GaloisField {
  private expTable: Uint8Array;
  private logTable: Uint8Array;

  constructor() {
    this.expTable = new Uint8Array(FIELD_SIZE * 2);
    this.logTable = new Uint8Array(FIELD_SIZE);
    this.initializeTables();
  }

  /**
   * Initialize exp and log lookup tables
   * exp[i] = α^i, log[α^i] = i
   * α is primitive element (generator = 2)
   */
  private initializeTables(): void {
    let x = 1;
    for (let i = 0; i < FIELD_SIZE - 1; i++) {
      this.expTable[i] = x;
      this.logTable[x] = i;
      x = this.multiply2(x);
    }
    
    // α^255 = α^0 = 1 (cycle)
    this.expTable[FIELD_SIZE - 1] = this.expTable[0];
    
    // Duplicate for convenience (avoids modulo in exp)
    for (let i = FIELD_SIZE; i < FIELD_SIZE * 2; i++) {
      this.expTable[i] = this.expTable[i - (FIELD_SIZE - 1)];
    }
  }

  /**
   * Multiply by 2 (x) in GF(256)
   */
  private multiply2(x: number): number {
    if (x & 0x80) {
      return ((x << 1) ^ PRIMITIVE_POLYNOMIAL) & 0xff;
    }
    return (x << 1) & 0xff;
  }

  /**
   * Add two elements (XOR in GF(256))
   */
  add(a: number, b: number): number {
    return a ^ b;
  }

  /**
   * Subtract two elements (same as add in GF(256))
   */
  sub(a: number, b: number): number {
    return a ^ b;
  }

  /**
   * Multiply two elements using log/exp tables
   */
  multiply(a: number, b: number): number {
    if (a === 0 || b === 0) return 0;
    const logSum = (this.logTable[a] + this.logTable[b]);
    return this.expTable[logSum % (FIELD_SIZE - 1)];
  }

  /**
   * Divide two elements
   */
  divide(a: number, b: number): number {
    if (b === 0) throw new Error('Division by zero in GF(256)');
    if (a === 0) return 0;
    const logDiff = (this.logTable[a] + (FIELD_SIZE - 1) - this.logTable[b]);
    return this.expTable[logDiff % (FIELD_SIZE - 1)];
  }

  /**
   * Raise element to power
   */
  pow(x: number, power: number): number {
    if (power === 0) return 1;
    if (x === 0) return 0;
    return this.expTable[(this.logTable[x] * power) % (FIELD_SIZE - 1)];
  }

  /**
   * Multiplicative inverse
   */
  inverse(x: number): number {
    if (x === 0) throw new Error('Cannot invert zero');
    return this.expTable[FIELD_SIZE - 1 - this.logTable[x]];
  }

  /**
   * Get exp table value
   */
  exp(x: number): number {
    return this.expTable[x];
  }

  /**
   * Get log table value
   */
  log(x: number): number {
    if (x === 0) throw new Error('Log of zero is undefined');
    return this.logTable[x];
  }
}

// Singleton instance
export const GF = new GaloisField();
