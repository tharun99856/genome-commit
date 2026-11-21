# Constraint Screening - Design

## Architecture

```
Input: index, payload bytes
  ↓
[Salt Iterator]
  ↓
[Scrambler] ← seeded by (index + salt)
  ↓
[Bits → Bases Mapper]
  ↓
[Constraint Checker]
  ↓ (pass/fail)
If fail → increment salt, retry
If pass → return (strand, salt)
```

## Data Structures

```typescript
interface OligoConstraints {
  minGC: number;        // 0.40
  maxGC: number;        // 0.60
  maxRun: number;       // 3
  targetLength: number; // ~150 nt
}

interface ConstraintResult {
  passes: boolean;
  gcContent: number;
  maxRun: number;
  length: number;
  violations: string[];
}

interface ScreeningResult {
  strand: string;       // Base sequence (ACGT)
  salt: number;         // Final salt value used
  attempts: number;     // Number of iterations
  constraints: ConstraintResult;
}
```

## Algorithms

### GC Content Calculation
```typescript
function calculateGC(sequence: string): number {
  const gcCount = sequence.split('').filter(b => b === 'G' || b === 'C').length;
  return gcCount / sequence.length;
}
```

### Max Run Detection
```typescript
function findMaxRun(sequence: string): number {
  let maxRun = 1;
  let currentRun = 1;
  
  for (let i = 1; i < sequence.length; i++) {
    if (sequence[i] === sequence[i-1]) {
      currentRun++;
      maxRun = Math.max(maxRun, currentRun);
    } else {
      currentRun = 1;
    }
  }
  
  return maxRun;
}
```

### Salt Iteration Strategy
```typescript
function screenStrand(
  index: number,
  payload: Uint8Array,
  constraints: OligoConstraints
): ScreeningResult {
  for (let salt = 0; salt < 256; salt++) {
    // Scramble with deterministic keystream
    const scrambled = scramble(payload, index, salt);
    
    // Map to bases (2 bits per base)
    const strand = bitsToBase(scrambled);
    
    // Check constraints
    const result = checkConstraints(strand, constraints);
    
    if (result.passes) {
      return {
        strand,
        salt,
        attempts: salt + 1,
        constraints: result
      };
    }
  }
  
  throw new Error(`No valid strand found after 256 attempts for index ${index}`);
}
```

## Bits-to-Base Mapping

Standard 2-bit encoding:
```
00 → A
01 → C
10 → G
11 → T
```

This maintains information density (4 bases = 1 byte) but doesn't inherently prevent runs.

**Alternative considered**: Rotating ternary (Goldman et al.)
- More complex, lower density
- Propagates errors during decoding
- Rejected in favor of screening approach

## Performance Optimization

1. **Early Exit**: Check GC and runs incrementally during generation
2. **Cache Results**: Store (index, payload hash) → salt mapping
3. **Parallel Screening**: Process multiple oligos concurrently

## Edge Cases

- **All attempts fail**: Extremely rare (10^-12), log and throw error
- **Empty payload**: Return minimal valid strand
- **Payload shorter than target**: Pad deterministically

## Integration Points

- **Input**: From oligo record formatter (index + payload + inner check)
- **Output**: To FASTA exporter (with primers attached)
- **Dependencies**: Scrambler module, base conversion utilities
