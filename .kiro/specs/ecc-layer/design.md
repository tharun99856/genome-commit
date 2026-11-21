# Error Correction Layer - Design

## Architecture

```
Encode:
  Data (variable size)
    ↓
  [Chunker] → k-byte blocks
    ↓
  [RS Encoder] → n-byte codewords
    ↓
  [Block Formatter] → structured output

Decode:
  Received codewords (with errors/erasures)
    ↓
  [Erasure Marker] → identify missing symbols
    ↓
  [RS Decoder] → corrected blocks
    ↓
  [Block Assembler] → original data
```

## Data Structures

```typescript
interface RSParameters {
  n: number;        // Total symbols (255 for GF(256))
  k: number;        // Data symbols
  primitive: number; // Primitive polynomial
}

interface RSCodeword {
  symbols: Uint8Array; // n bytes (data + parity)
  isSystematic: boolean;
}

interface DecodeResult {
  data: Uint8Array;
  errorsDetected: number;
  errorsCorrected: number;
  erasuresProvided: number;
  success: boolean;
}

interface ECCConfig {
  standardMode: RSParameters; // Higher k, lower overhead
  hardMode: RSParameters;     // RS(255, 111)
}
```

## Reed-Solomon Implementation Options

### Option 1: Use Existing Library
- **Candidate**: `reed-solomon` npm package or `@stablelib/rs`
- **Pros**: Tested, optimized, immediate use
- **Cons**: External dependency, black box

### Option 2: Custom Implementation
- **Pros**: Full control, educational value, Kiro-generated
- **Cons**: Must be thoroughly property-tested

**Decision**: Start with Option 1 for Gate 1 deadline. Consider Option 2 if time permits and for learning value.

## Systematic Encoding

Systematic form: `[data (k bytes) | parity (n-k bytes)]`

Advantages:
- Data is directly readable (first k symbols)
- Simpler integration with chunking
- Standard for storage applications

## Erasure Handling

In DNA context, erasures come from:
- **Strand dropout**: Entire oligo missing → mark all its symbols as erasures
- **Failed constraint screening**: Rare, but strand might not decode

Erasure locations are known (by index), so decoder can leverage this:
- Erasure-only decoding: correct up to n-k erasures
- Mixed decoding: 2*errors + erasures ≤ n-k

## Block Organization Strategy

### Cross-Strand Protection
```
Data:    D0  D1  D2  ... Dk-1
Strands: S0  S1  S2  ... Sn-1

RS Block: [S0[0], S1[0], S2[0], ..., Sn-1[0]]
         [S0[1], S1[1], S2[1], ..., Sn-1[1]]
         ...
```

Each RS block spans multiple strands. If a strand drops, it creates erasures across all blocks, but RS corrects them.

**Alternative**: Each strand is independent RS codeword
- Simpler but less efficient
- Dropped strand = total loss
- Requires more redundancy

**Chosen**: Cross-strand approach for better efficiency

## Error Detection

Before attempting correction:
1. Compute syndrome (S = r·H^T where r is received word)
2. If syndrome is zero, no errors
3. If non-zero, attempt correction
4. If uncorrectable, return failure

## Performance Considerations

- **Encoding**: O(n * (n-k)) per block
- **Decoding**: O(n^2) worst case (Berlekamp-Massey)
- **Bottleneck**: Multiple blocks in large bundles

For 2KB bundle with RS(255, 111):
- ~18 RS blocks needed
- Encoding: ~20ms
- Decoding: ~50ms (with errors)

## Integration Points

- **Input (encode)**: Chunked bundle data
- **Output (encode)**: RS-protected blocks mapped to oligos
- **Input (decode)**: Received oligos with error/erasure markers
- **Output (decode)**: Corrected bundle data

## Testing Strategy

1. **GF Arithmetic Tests**: Verify field operations (add, multiply, inverse)
2. **Generator Polynomial**: Verify roots are correct
3. **Syndrome Calculation**: Known error patterns
4. **Correction Capacity**: Boundary tests (exactly k/2 errors)
5. **Property Tests**: Random errors up to capacity

## Fallback Strategy

If RS implementation issues arise:
- Use simpler repetition code (3x or 5x redundancy)
- Majority voting per symbol
- Much lower efficiency but guaranteed to work
