---
inclusion: always
---

# Testing Invariants

## The Golden Rule

**Every codec change must keep the round-trip property tests green.**

Round-trip property: `decode(encode(data)) === data` for all valid inputs.

## Core Property Tests

### Must Always Pass

1. **Bit-Perfect Round-Trip**
   ```typescript
   test('roundtrip: small bundle', () => {
     const original = createTestBundle(2048); // 2KB
     const encoded = encode(original);
     const decoded = decode(encoded);
     expect(decoded).toEqual(original);
   });
   ```

2. **Constraint Compliance**
   ```typescript
   test('all oligos pass constraints', () => {
     const oligos = encode(testData);
     oligos.forEach(oligo => {
       expect(checkGCContent(oligo)).toBe(true);
       expect(checkMaxRun(oligo)).toBe(true);
       expect(checkLength(oligo)).toBe(true);
     });
   });
   ```

3. **Noise Resilience** (Standard Mode)
   ```typescript
   test('roundtrip with 5% substitution + 3% dropout', () => {
     const original = createTestBundle(2048);
     const encoded = encode(original);
     const noisy = simulateNoise(encoded, {
       substitution: 0.05,
       dropout: 0.03,
       readsPerStrand: 10
     });
     const decoded = decode(noisy);
     expect(decoded).toEqual(original);
   });
   ```

4. **Git Integrity**
   ```typescript
   test('decoded bundle passes git verification', async () => {
     const bundlePath = await decodeToFile(encoded);
     const verifyResult = await exec(`git bundle verify ${bundlePath}`);
     expect(verifyResult.exitCode).toBe(0);
     
     const cloneResult = await exec(`git clone ${bundlePath} test-repo`);
     expect(cloneResult.exitCode).toBe(0);
     
     const fsckResult = await exec(`git -C test-repo fsck`);
     expect(fsckResult.exitCode).toBe(0);
   });
   ```

## Test Coverage Requirements

- **Unit tests**: Each codec component (chunking, RS, scrambling, constraint screening)
- **Integration tests**: Full encode/decode pipeline
- **Property tests**: Randomized inputs, 100+ trials for Gate 1
- **Regression tests**: Any bug fix gets a test case

## Continuous Validation

Use the PostFileSave hook to run round-trip tests automatically:

```bash
npm run test:roundtrip
```

Exit code 0 = all green, proceed confidently.

## Gate 1 Success Criteria (Nov 17)

**100 out of 100 random trials must pass:**
- 2KB bundle payload
- 5% substitution per read
- 3% strand dropout
- 10 reads per strand
- 100% constraint compliance

**If any trial fails:**
1. Capture the failing seed
2. Debug with that exact seed
3. Fix and re-run all 100 trials

## Performance Benchmarks

Track these to catch regressions:

- **Encode throughput**: ~10KB/sec minimum
- **Constraint screening**: <1s per 100 oligos (salt search)
- **Decode throughput**: ~5KB/sec minimum (consensus + RS)

## Test Organization

```
tests/
  unit/
    chunking.test.ts
    reed-solomon.test.ts
    scrambler.test.ts
    constraints.test.ts
  integration/
    encode-decode.test.ts
    git-bridge.test.ts
  property/
    roundtrip.test.ts   # The critical one
    noise-resilience.test.ts
  fixtures/
    test-repos/         # Small git bundles for testing
```

## When Tests Fail

1. **Don't disable tests** - fix the code or understand why the property is wrong
2. **Bisect the change** - what commit broke it?
3. **Minimal reproduction** - isolate the failing case
4. **Update KIRO_LOG.md** - document the issue and fix

## Property Test Strategy

Use Vitest with randomized seeds:

```typescript
test.each(Array.from({length: 100}, (_, i) => i))(
  'roundtrip trial %d',
  (seed) => {
    const rng = seededRandom(seed);
    const data = generateRandomBundle(rng, 2048);
    // ... encode, mutate, decode
    expect(decoded).toEqual(data);
  }
);
```

**Why 100 trials?** At 95% confidence, catches issues that occur 3% of the time.
