/**
 * Polynomial operations in GF(256)
 */

import { GF } from './galois-field';

/**
 * Polynomial in GF(256)
 * Coefficients stored with highest degree first
 */
export class Polynomial {
  coefficients: Uint8Array;

  constructor(coefficients: Uint8Array | number[]) {
    this.coefficients = coefficients instanceof Uint8Array 
      ? coefficients 
      : new Uint8Array(coefficients);
    this.trimLeadingZeros();
  }

  /**
   * Remove leading zero coefficients
   */
  private trimLeadingZeros(): void {
    let firstNonZero = 0;
    while (firstNonZero < this.coefficients.length - 1 && this.coefficients[firstNonZero] === 0) {
      firstNonZero++;
    }
    if (firstNonZero > 0) {
      this.coefficients = this.coefficients.slice(firstNonZero);
    }
  }

  /**
   * Degree of polynomial
   */
  degree(): number {
    return this.coefficients.length - 1;
  }

  /**
   * Get coefficient at position
   */
  getCoeff(i: number): number {
    return this.coefficients[i] || 0;
  }

  /**
   * Evaluate polynomial at x
   */
  evaluate(x: number): number {
    let result = 0;
    for (const coeff of this.coefficients) {
      result = GF.add(GF.multiply(result, x), coeff);
    }
    return result;
  }

  /**
   * Multiply polynomial by scalar
   */
  multiplyScalar(scalar: number): Polynomial {
    const result = new Uint8Array(this.coefficients.length);
    for (let i = 0; i < this.coefficients.length; i++) {
      result[i] = GF.multiply(this.coefficients[i], scalar);
    }
    return new Polynomial(result);
  }

  /**
   * Add two polynomials
   */
  add(other: Polynomial): Polynomial {
    const maxLen = Math.max(this.coefficients.length, other.coefficients.length);
    const result = new Uint8Array(maxLen);
    
    for (let i = 0; i < maxLen; i++) {
      const a = i < this.coefficients.length ? this.coefficients[i] : 0;
      const b = i < other.coefficients.length ? other.coefficients[i] : 0;
      result[i] = GF.add(a, b);
    }
    
    return new Polynomial(result);
  }

  /**
   * Multiply two polynomials
   */
  multiply(other: Polynomial): Polynomial {
    const result = new Uint8Array(this.coefficients.length + other.coefficients.length - 1);
    
    for (let i = 0; i < this.coefficients.length; i++) {
      for (let j = 0; j < other.coefficients.length; j++) {
        result[i + j] = GF.add(
          result[i + j],
          GF.multiply(this.coefficients[i], other.coefficients[j])
        );
      }
    }
    
    return new Polynomial(result);
  }

  /**
   * Divide polynomial by another, return quotient and remainder
   */
  divide(divisor: Polynomial): { quotient: Polynomial; remainder: Polynomial } {
    let remainder = new Polynomial(this.coefficients);
    const quotientCoeffs: number[] = [];
    
    while (remainder.degree() >= divisor.degree() && remainder.coefficients[0] !== 0) {
      const scale = GF.divide(remainder.coefficients[0], divisor.coefficients[0]);
      quotientCoeffs.push(scale);
      
      const term = divisor.multiplyScalar(scale);
      remainder = remainder.add(term);
      
      // Remove leading coefficient
      remainder.coefficients = remainder.coefficients.slice(1);
      if (remainder.coefficients.length === 0) {
        remainder.coefficients = new Uint8Array([0]);
      }
    }
    
    return {
      quotient: new Polynomial(quotientCoeffs.length > 0 ? quotientCoeffs : [0]),
      remainder
    };
  }

  /**
   * Create polynomial from roots: (x - r1)(x - r2)...(x - rn)
   */
  static fromRoots(roots: number[]): Polynomial {
    let poly = new Polynomial([1]);
    
    for (const root of roots) {
      const term = new Polynomial([1, root]);
      poly = poly.multiply(term);
    }
    
    return poly;
  }
}
