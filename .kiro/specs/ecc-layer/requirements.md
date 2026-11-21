# Error Correction Layer - Requirements

## Overview

Implement Reed-Solomon error correction to protect against substitution errors and strand dropout in simulated DNA storage.

## Acceptance Criteria

**AC1: RS(255, 111) Encoding**
- Encode 111 data bytes into 255 total bytes
- 144 parity bytes (56% overhead)
- Support configurable (n, k) parameters for tuning

**AC2: Error Correction**
- Correct up to 72 symbol errors (random errors)
- Correct up to 144 erasures (known missing positions)
- Mixed: correct e errors + d erasures where 2e + d ≤ 144

**AC3: Block Structure**
- Organize data into RS blocks across oligos
- Each RS block protects multiple strands
- Missing strands become erasures

**AC4: Deterministic Encoding**
- Same input always produces same codeword
- Use standard generator polynomial (GF(256) with primitive polynomial)

**AC5: Round-Trip Integrity**
- `decode(encode(data)) === data` for error-free case
- Property holds under noise within correction capacity

## Mathematical Foundation

**Galois Field**: GF(2^8) with primitive polynomial x^8 + x^4 + x^3 + x^2 + 1

**Error Budget Analysis** (5% per-base substitution rate):
- 4 bases per byte (2 bits per base)
- Per-byte error probability: 1 - (0.95)^4 ≈ 0.185 (18.5%)
- For 255-byte block: expected errors ≈ 47, σ ≈ 6
- RS(255, 111) corrects 72 errors → 4.2σ headroom

**Standard Mode** (10 reads/strand with consensus):
- Consensus voting reduces errors dramatically
- Residual error rate << 1% after majority vote
- Need far less correction capacity
- Can use RS(255, 200) or similar for lower overhead

## Constraints

- Must use vetted RS implementation or property-tested custom code
- No floating-point arithmetic (integer GF operations only)
- Support both systematic (data + parity) and non-systematic encoding

## Test Cases

1. **Zero Errors**: Verify round-trip on clean data
2. **Boundary Errors**: Exactly 72 random errors, all corrected
3. **Mixed Errors**: Combinations of errors + erasures
4. **Beyond Capacity**: 73+ errors, detect failure gracefully
5. **Property Test**: Random errors up to capacity, always corrects

## References

- **Berlekamp-Welch Algorithm**: Efficient decoding for Reed-Solomon
- **Forney Algorithm**: Error evaluator polynomial
- Standard reference: "Error Control Coding" by Lin & Costello
