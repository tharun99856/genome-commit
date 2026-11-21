# Error Correction Layer - Tasks

## Implementation Checklist

### Phase 1: Library Evaluation
- [ ] Research RS libraries for Node.js/TypeScript
- [ ] Evaluate `reed-solomon`, `@stablelib/rs`, `rs-codec`
- [ ] Test basic encode/decode with chosen library
- [ ] Verify GF(256) support and primitive polynomial

### Phase 2: Core Encoding
- [ ] Implement `encodeBlock(data: Uint8Array, params: RSParameters): RSCodeword`
- [ ] Support systematic encoding
- [ ] Implement `chunker(data: Uint8Array, k: number): Uint8Array[]`
- [ ] Unit tests: known inputs with expected parity

### Phase 3: Core Decoding
- [ ] Implement `decodeBlock(received: Uint8Array, erasures?: number[], params: RSParameters): DecodeResult`
- [ ] Handle erasure-only decoding
- [ ] Handle mixed error + erasure decoding
- [ ] Return success/failure status with error counts

### Phase 4: Block Organization
- [ ] Implement cross-strand RS block layout
- [ ] Map RS blocks to oligo indices
- [ ] Handle variable-length data (padding strategy)
- [ ] Verify block boundaries align with oligo structure

### Phase 5: Testing
- [ ] Round-trip test: `decode(encode(data)) === data`
- [ ] Boundary test: exactly (n-k)/2 random errors
- [ ] Erasure test: up to (n-k) missing symbols
- [ ] Mixed test: various error + erasure combinations
- [ ] Property test: 100 trials with random errors under capacity
- [ ] Beyond-capacity test: detect uncorrectable errors

### Phase 6: Parameter Tuning
- [ ] Benchmark RS(255, 111) on 2KB bundle
- [ ] Test standard-mode parameters (less overhead)
- [ ] Measure encode/decode performance
- [ ] Validate 4σ error budget holds

### Phase 7: Integration
- [ ] Connect to chunking module
- [ ] Connect to oligo formatter
- [ ] Integrate with noise simulator for end-to-end test
- [ ] Add to full round-trip property test

## Dependencies

**Requires**:
- RS library (external or custom)
- Chunking utilities

**Enables**:
- Noise-resilient decoding
- Full codec pipeline
