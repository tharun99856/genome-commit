# Constraint Screening - Tasks

## Implementation Checklist

### Phase 1: Core Constraint Checks
- [ ] Implement `calculateGC(sequence: string): number`
- [ ] Implement `findMaxRun(sequence: string): number`
- [ ] Implement `checkConstraints(strand, constraints): ConstraintResult`
- [ ] Unit tests for each check function with known inputs

### Phase 2: Bits-to-Base Conversion
- [ ] Implement `bitsToBase(data: Uint8Array): string`
- [ ] Implement `baseToBits(sequence: string): Uint8Array`
- [ ] Verify round-trip: `baseToBits(bitsToBase(data)) === data`
- [ ] Unit tests with edge cases (empty, odd-length)

### Phase 3: Salt Iteration
- [ ] Implement `screenStrand(index, payload, constraints): ScreeningResult`
- [ ] Integrate with scrambler (dependency)
- [ ] Add attempt counter and logging
- [ ] Handle exhaustion case (all 256 salts fail)

### Phase 4: Testing
- [ ] Property test: all generated strands pass constraints
- [ ] Performance test: 1000 strands under time budget
- [ ] Edge case tests: pathological inputs
- [ ] Integration test with full encode pipeline

### Phase 5: Optimization (if needed)
- [ ] Profile screening bottlenecks
- [ ] Implement early-exit checks
- [ ] Consider parallel processing
- [ ] Benchmark improvements

## Dependencies

**Requires**:
- Scrambler module (for salt-based keystream)
- Base conversion utilities

**Enables**:
- FASTA export
- Full encode pipeline
