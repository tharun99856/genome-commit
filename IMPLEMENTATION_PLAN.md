# Implementation Plan: Git-Hash-Guided RS Erasure Coding

**Goal**: Build a DNA storage codec where git's own object hashes identify corrupt strands, enabling RS erasure coding to correct 2x more errors at zero overhead.

**Status**: Phase 1 - Foundation  
**Timeline**: 5-7 days  
**Risk**: High (novel integration)  
**Reward**: High (genuinely novel contribution)

---

## The Novel Contribution

### Traditional RS Error Correction
- RS(n, k) can correct up to `(n-k)/2` errors
- OR correct up to `(n-k)` erasures (known bad positions)
- Erasures are 2x more efficient than errors

### Our Innovation: Git Hashes as Erasure Locators
1. **Git bundle → objects** (blobs, trees, commits)
2. **Each object → specific strand range** in the encoding
3. **After decode**: verify each git object's SHA-1 hash
4. **Failed hash** → we know EXACTLY which strands are corrupt
5. **Flag those strands as erasures** → RS corrects 2x more
6. **Zero added overhead** - git already carries the checksums!

### Why This Matters
- Normal RS(255, 111): 144 parity bytes, corrects 72 errors
- With erasure flagging: corrects 144 erasures (2x improvement)
- Git hashes identify most corrupt strands for free
- Demonstration: "parity alone would fail, git hashes rescued it"

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                     Git Repository                          │
│  (commits, trees, blobs with SHA-1 hashes)                 │
└────────────────────┬────────────────────────────────────────┘
                     │ git bundle create
                     ▼
┌─────────────────────────────────────────────────────────────┐
│                    Git Bundle File                          │
│  (packfile format: objects + refs + prerequisites)          │
└────────────────────┬────────────────────────────────────────┘
                     │ parse packfile
                     ▼
┌─────────────────────────────────────────────────────────────┐
│              Git Object Extraction                          │
│  object_id → [type, size, content, sha1_hash]              │
│  Create object_index → strand_range mapping                 │
└────────────────────┬────────────────────────────────────────┘
                     │ chunk into blocks
                     ▼
┌─────────────────────────────────────────────────────────────┐
│                 Reed-Solomon Encoding                       │
│  - Split data into k data shards                           │
│  - Generate (n-k) parity shards                            │
│  - Track: shard_index → object_ids mapping                 │
└────────────────────┬────────────────────────────────────────┘
                     │ per-shard processing
                     ▼
┌─────────────────────────────────────────────────────────────┐
│              Strand Record Creation                         │
│  [index | salt | payload | inner_check]                    │
│  - Scramble with keystream                                 │
│  - Convert to DNA bases                                    │
│  - Screen for constraints (GC, runs)                       │
└────────────────────┬────────────────────────────────────────┘
                     │ attach primers
                     ▼
┌─────────────────────────────────────────────────────────────┐
│                   DNA Oligos (FASTA)                        │
│  >oligo_0000                                               │
│  ATCG[primer]PAYLOAD[primer]                               │
└─────────────────────────────────────────────────────────────┘

                     ═══════════════════
                     NOISE SIMULATION
                     ═══════════════════

┌─────────────────────────────────────────────────────────────┐
│              Noisy DNA Reads (FASTA)                        │
│  - 5% substitution per read                                │
│  - 3% strand dropout                                       │
│  - 10 reads per strand                                     │
└────────────────────┬────────────────────────────────────────┘
                     │ consensus voting
                     ▼
┌─────────────────────────────────────────────────────────────┐
│              Consensus Oligos                               │
│  Majority vote across reads → single strand per index       │
└────────────────────┬────────────────────────────────────────┘
                     │ parse & descramble
                     ▼
┌─────────────────────────────────────────────────────────────┐
│              Reed-Solomon Decoding                          │
│  - Collect shards (mark missing as erasures)               │
│  - RS reconstruct → raw object data                        │
└────────────────────┬────────────────────────────────────────┘
                     │ verify object hashes
                     ▼
┌─────────────────────────────────────────────────────────────┐
│          Git Hash Verification & Retry                      │
│  FOR each object:                                          │
│    computed_hash = SHA1(object_content)                    │
│    IF computed_hash != stored_hash:                        │
│      flag corresponding shards as ERASURES                 │
│      RS decode again with erasure hints                    │
└────────────────────┬────────────────────────────────────────┘
                     │ reassemble bundle
                     ▼
┌─────────────────────────────────────────────────────────────┐
│                Reconstructed Bundle                         │
│  git bundle verify → git clone → git fsck                  │
└─────────────────────────────────────────────────────────────┘
```

---

## Phase 1: Foundation (Days 1-2)

### 1.1 Git Bundle Integration
**File**: `src/git/bundle.ts`

```typescript
interface GitObject {
  id: string;           // SHA-1 hash
  type: 'blob' | 'tree' | 'commit' | 'tag';
  size: number;
  content: Uint8Array;
  hash: string;         // Stored for verification
}

interface GitBundle {
  objects: GitObject[];
  refs: Record<string, string>;
  size: number;
  data: Uint8Array;     // Raw bundle bytes
}

// Create bundle from repo path
async function createBundle(repoPath: string, output: string): Promise<GitBundle>

// Parse bundle file
function parseBundle(bundleData: Uint8Array): GitBundle

// Verify bundle integrity
async function verifyBundle(bundlePath: string): Promise<boolean>
```

**Tasks**:
- [x] Install git (already available)
- [ ] Create test git repo with known objects
- [ ] Implement `createBundle()` wrapper around `git bundle create`
- [ ] Implement `parseBundle()` to extract objects
- [ ] Implement `verifyBundle()` for integrity checks
- [ ] Unit tests for bundle operations

### 1.2 Real Reed-Solomon Library Integration
**File**: `src/ecc/rs-wrapper.ts`

```typescript
import { encode, reconstruct } from 'wasm-reed-solomon-erasure';

interface RSConfig {
  dataShards: number;     // k
  parityShards: number;   // n-k
  shardSize: number;      // bytes per shard
}

// Encode data into shards
function rsEncode(data: Uint8Array, config: RSConfig): Uint8Array[]

// Decode with erasure hints
function rsDecode(
  shards: (Uint8Array | null)[],
  config: RSConfig,
  erasureIndices: number[]
): Uint8Array
```

**Tasks**:
- [x] Install `wasm-reed-solomon-erasure`
- [ ] Create wrapper API matching our needs
- [ ] Unit tests for encode/decode round-trip
- [ ] Unit tests for erasure correction
- [ ] Benchmark correction capacity

### 1.3 Object → Strand Mapping
**File**: `src/codec/object-mapping.ts`

```typescript
interface StrandRange {
  startShard: number;
  endShard: number;
  startOffset: number;
  endOffset: number;
}

interface ObjectMap {
  objectId: string;
  range: StrandRange;
}

// Build mapping from objects to shard ranges
function createObjectMap(
  objects: GitObject[],
  config: RSConfig
): ObjectMap[]

// Given failed object hash, return corrupt shard indices
function objectToErasures(
  objectId: string,
  objectMap: ObjectMap[]
): number[]
```

**Tasks**:
- [ ] Design mapping algorithm
- [ ] Implement object → shard range calculation
- [ ] Implement reverse lookup (object_id → erasure indices)
- [ ] Unit tests with mock objects

---

## Phase 2: Encoder Pipeline (Days 3-4)

### 2.1 New Encoder with RS
**File**: `src/codec/encoder-v2.ts`

```typescript
interface EncodeOptionsV2 {
  dataShards: number;       // e.g., 111
  parityShards: number;     // e.g., 144
  constraints?: OligoConstraints;
}

interface EncodeResultV2 {
  oligos: Oligo[];
  objectMap: ObjectMap[];   // Critical for decoder!
  stats: EncodeStatsV2;
}

function encodeGitBundle(
  bundle: GitBundle,
  options: EncodeOptionsV2
): EncodeResultV2
```

**Pipeline**:
1. Parse git bundle → objects
2. Serialize objects with metadata (id, type, size, content)
3. Build object_map (track byte ranges)
4. RS encode (data shards + parity shards)
5. Per-shard: index + salt + payload + check
6. Scramble → bases → screen constraints
7. Export FASTA with metadata JSON

**Tasks**:
- [ ] Implement full pipeline
- [ ] Serialize object_map to JSON
- [ ] Integration test: bundle → oligos
- [ ] Verify constraint compliance

### 2.2 FASTA Export with Metadata
**File**: `src/codec/fasta.ts`

```typescript
interface FASTAExport {
  oligosFasta: string;      // DNA sequences
  metadataJson: string;     // object_map + config
}

function exportFASTA(result: EncodeResultV2): FASTAExport
function importFASTA(fasta: string, metadata: string): ParsedOligos
```

---

## Phase 3: Decoder with Hash-Guided Erasures (Days 4-5)

### 3.1 New Decoder with Verification
**File**: `src/codec/decoder-v2.ts`

```typescript
interface DecodeOptionsV2 {
  objectMap: ObjectMap[];    // From encoder metadata
  rsConfig: RSConfig;
  maxRetries: number;         // Retry with erasures
}

interface DecodeResultV2 {
  bundle: GitBundle;
  stats: DecodeStatsV2;
  success: boolean;
}

interface DecodeStatsV2 {
  oligosReceived: number;
  shardsRecovered: number;
  objectsVerified: number;
  objectsFailed: number;
  erasuresDetected: number;
  rsCorrections: number;
  hashGuidedRescues: number;  // The key metric!
}

function decodeToGitBundle(
  oligos: Oligo[],
  options: DecodeOptionsV2
): DecodeResultV2
```

**Pipeline**:
1. Parse FASTA + metadata
2. Descramble strands
3. **First pass**: RS decode without erasure hints
4. Reassemble objects
5. **Verify each object hash** (SHA-1)
6. IF hashes fail:
   - Map failed objects → corrupt shard indices
   - **Second pass**: RS decode WITH erasures flagged
7. Re-verify hashes
8. Assemble git bundle
9. `git bundle verify` + `git fsck`

**Tasks**:
- [ ] Implement two-pass decode
- [ ] Implement SHA-1 verification per object
- [ ] Implement hash → erasure mapping
- [ ] Track stats (rescues via git hashes)
- [ ] Integration test: oligos → verified bundle

---

## Phase 4: Demo & Testing (Days 5-6)

### 4.1 Property Tests
**File**: `tests/property/git-hash-rescue.test.ts`

```typescript
describe('Git Hash-Guided RS Erasure', () => {
  it('rescues bundle when parity alone would fail', () => {
    // 1. Create small git repo
    // 2. Encode to DNA with RS(111, 144)
    // 3. Inject noise that exceeds 72-error threshold
    // 4. Decode: first pass fails
    // 5. Git hashes identify corrupt objects
    // 6. Second pass with erasures: SUCCESS
    // 7. Verify: stats.hashGuidedRescues > 0
  });
  
  it('100 trials with git verification', () => {
    // Similar to Gate 1, but with git bundles
  });
});
```

### 4.2 CLI for Demo
**File**: `src/cli.ts`

```bash
# Encode a repo
node cli.ts encode ./my-repo output.fasta

# Simulate noise
node cli.ts mutate output.fasta noisy.fasta --sub 0.07 --dropout 0.05

# Decode and verify
node cli.ts decode noisy.fasta recovered.bundle

# Verify with git
git bundle verify recovered.bundle
git clone recovered.bundle test-clone
git -C test-clone fsck
```

### 4.3 Update UI
- Show "Git Object Integrity" panel
- Display "Hash-Guided Rescues" counter
- Visualize which objects failed/passed verification
- Show RS decode attempts (pass 1 vs pass 2)

---

## Phase 5: Git Remote Helper (Stretch - Day 7)

**File**: `git-remote-dna`

```bash
#!/usr/bin/env node
# Git remote helper for DNA storage
# Usage: git push dna::tube
#        git clone dna::tube
```

This enables:
- `git push dna::simulation` → encode to FASTA
- `git clone dna::noisy-tube` → decode from FASTA
- Incremental pushes (only new commits)
- Real git workflow integration

---

## Success Metrics

### Technical
- [ ] RS(111, 144) encoding/decoding works
- [ ] Git object hashes verified correctly
- [ ] Hash-guided erasure detection functional
- [ ] Demonstration: rescue scenario that parity alone fails
- [ ] 100/100 trials pass with git verification

### Demo Quality
- [ ] Video shows git repo → DNA → recovery
- [ ] Counter shows "Hash-Guided Rescues: N"
- [ ] Git commands shown: bundle verify, clone, fsck
- [ ] Clear explanation of the novel contribution

### Documentation
- [ ] README updated with real architecture
- [ ] PRD rewritten to match implementation
- [ ] Simulation disclaimers prominent
- [ ] Citations to DNA Fountain, git-bundle format

---

## Risk Mitigation

### High Risk: Git Bundle Parsing
**Mitigation**: Use git CLI for parsing, not manual packfile reading
```bash
git bundle unbundle < bundle.file
git cat-file -t <object>
git cat-file -s <object>
git cat-file -p <object>
```

### High Risk: RS Library Incompatibility
**Mitigation**: Test encode/decode with library immediately (Phase 1)

### Medium Risk: Object → Shard Mapping Complexity
**Mitigation**: Start with simple linear mapping, optimize later

### Medium Risk: Schedule Pressure
**Mitigation**: 
- Phase 1-3 are MUST-HAVE
- Phase 4 can be simplified
- Phase 5 is stretch goal only

---

## Timeline Breakdown

| Day | Phase | Deliverable | Hours |
|-----|-------|------------|-------|
| 1 | 1.1 | Git bundle integration | 4 |
| 1 | 1.2 | RS library wrapper | 4 |
| 2 | 1.3 | Object mapping | 4 |
| 2 | 2.1 | Encoder v2 start | 4 |
| 3 | 2.1 | Encoder v2 complete | 6 |
| 3 | 2.2 | FASTA export | 2 |
| 4 | 3.1 | Decoder v2 | 8 |
| 5 | 3.1 | Hash verification | 4 |
| 5 | 4.1 | Property tests | 4 |
| 6 | 4.2 | CLI demo | 3 |
| 6 | 4.3 | UI updates | 3 |
| 6 | - | Testing & fixes | 2 |
| 7 | 5 | Git remote (stretch) | 6 |

**Total**: ~54 hours over 7 days

---

## Next Immediate Actions

1. ✅ Install `wasm-reed-solomon-erasure`
2. [ ] Create test git repo fixture
3. [ ] Test RS library with encode/decode
4. [ ] Implement git bundle wrapper
5. [ ] Build object → shard mapper

**Let's build something novel!** 🚀
