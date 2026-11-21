# Constraint Screening - Requirements

## Overview

Screen DNA oligo sequences against synthesis constraints by iterating salt values until a valid strand is produced.

## Acceptance Criteria

**AC1: GC Content Check**
- Calculate percentage of G and C bases in strand
- Pass if 40% ≤ GC% ≤ 60%
- Fail otherwise

**AC2: Homopolymer Run Check**
- Find longest consecutive run of identical bases
- Pass if max run ≤ 3
- Fail if any run > 3

**AC3: Strand Length**
- Payload region should be ~120-130 nt (excluding primers)
- Total with primers ~150 nt

**AC4: Salt Iteration**
- Start with salt = 0
- Increment salt and regenerate strand if constraints fail
- Return first passing configuration
- 1-byte salt (0-255) should be sufficient based on probability analysis

**AC5: Determinism**
- Same input (index + payload) must produce same salt for same constraints
- Scrambler must be seeded deterministically by index + salt

## Probability Analysis

For a random 150-nt strand:
- Expected runs of length 4+: ~2.3
- Probability of passing max-run-3: ~10%
- Expected GC content: 50% ± sqrt(150*0.25*0.75) ≈ 50% ± 5.3%
- Combined pass rate: ~8-12%

With 256 salt values, probability of no valid strand: (0.9)^256 ≈ 10^-12 (negligible)

## Constraints Reference

Based on Goldman et al. 2013:
- GC balance prevents secondary structure
- Short homopolymer runs prevent synthesis errors
- Strand length optimized for synthesis and sequencing technology

## Non-Functional Requirements

- Performance: Screen 100 oligos in <1 second
- No external dependencies for constraint checking
- Deterministic and reproducible results

## Test Cases

1. **Unit Test**: Known sequences with specific GC% and runs
2. **Property Test**: Any valid strand must pass all checks
3. **Edge Cases**: All-A, alternating AT, edge of GC bounds
4. **Performance**: 1000 random strands under time budget
