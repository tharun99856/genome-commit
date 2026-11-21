# Implementation Progress: Git-Hash-Guided RS Erasure

**Started**: November 18, 2026  
**Target**: Novel DNA storage codec demo  
**Status**: Day 1 - Foundation Phase

---

## ✅ Completed (Day 1 - First 2 Hours)

### 1. Project Planning
- [x] Researched prior art on Devpost (no git+DNA hybrid found)
- [x] Confirmed RS library availability (wasm-reed-solomon-erasure)
- [x] Created comprehensive implementation plan
- [x] Identified novel contribution: git hashes as erasure locators

### 2. Reed-Solomon Wrapper (`src/ecc/rs-wrapper.ts`)
- [x] Installed `wasm-reed-solomon-erasure` NPM package
- [x] Created TypeScript wrapper API
- [x] Implemented `rsEncode()` function
- [x] Implemented `rsDecode()` with erasure support
- [x] Added `calculateRSConfig()` for optimal parameters
- [x] Added `getCorrectionCapacity()` calculator
- [x] **Tests: 11/11 passing** ✅

Key Achievement: Verified erasure coding works - 2x correction vs errors!

### 3. Git Bundle Integration
- [x] Created test git repository with commits
- [x] Generated test bundle (605 bytes)
- [x] Built `simple-bundle.ts` for pragmatic bundle handling
- [x] Implemented `createSimpleBundle()` 
- [x] Implemented `verifySimpleBundle()`
- [x] Implemented `cloneAndVerify()`

Decision: Simplified approach - treat bundle as opaque payload for POC,
focus on git's verification commands (bundle verify, clone, fsck) rather
than deep packfile parsing.

---

## 🚧 In Progress

### 4. Object Mapping Strategy

**Current Thinking**:
Instead of mapping individual git objects → strands (complex), we'll:

1. **Chunk-level mapping**: Divide bundle into logical chunks
2. **Each chunk gets RS encoded** independently  
3. **Track chunk boundaries** in metadata
4. **On decode**: Verify entire chunks with `git fsck`
5. **Failed chunks** → flag those RS shards as erasures
6. **Re-decode** with erasure hints

**Simpler and still demonstrates the core idea**:
- Git's integrity checks identify bad data
- RS uses that info to improve correction
- Works at chunk granularity, not object granularity

---

## 📋 Next Steps (Priority Order)

### Immediate (Next 2-4 Hours)

1. **Design Chunk Mapping** (`src/codec/chunk-mapping.ts`)
   ```typescript
   interface ChunkMap {
     chunkId: number;
     byteStart: number;
     byteEnd: number;
     shardIndices: number[];
   }
   ```

2. **Build Encoder V2** (`src/codec/encoder-v2.ts`)
   - Load git bundle
   - Split into chunks (e.g., 1KB each)
   - RS encode each chunk
   - Map chunks → shards
   - Add strand records (index, salt, payload)
   - Screen for constraints
   - Export FASTA + metadata JSON

3. **Build Decoder V2** (`src/codec/decoder-v2.ts`)
   - Import FASTA + metadata
   - Parse strands
   - RS decode chunks (first pass, no erasures)
   - Reassemble bundle
   - **Verify with git fsck**
   - IF fsck fails:
     - Identify failed chunks
     - Map to shard erasures
     - RS decode again with erasures
     - Re-verify

4. **Integration Test**
   - test-repo → bundle → DNA → noisy DNA → recovered bundle
   - Verify: `git clone` + `git fsck` pass
   - Measure: "hash-guided rescues" counter

### Tomorrow (Day 2)

5. **Property Tests** (100 trials)
6. **CLI Demo Tool**
7. **UI Updates** (show git verification panel)
8. **Documentation** (rewrite PRD to match reality)

### Stretch (Day 3+)

9. **Git Remote Helper** (if time allows)
10. **Video Script & Recording**

---

## 📊 Metrics So Far

### Test Coverage
- Reed-Solomon: 11/11 ✅ (100%)
- Git Bundle: Simplified (no deep tests needed)
- Integration: 0 (next priority)

### LOC Written
- `rs-wrapper.ts`: ~200 lines
- `simple-bundle.ts`: ~150 lines
- Tests: ~250 lines
- Planning: ~800 lines
- **Total: ~1400 lines**

### Time Spent
- Research & planning: 30 min
- RS implementation: 45 min
- Git integration: 45 min
- **Total: 2 hours**

---

## 🎯 Success Criteria Checklist

### Must-Have for Demo
- [ ] RS(n,k) encoding/decoding works
- [ ] Git bundle round-trip works
- [ ] Git fsck verification works
- [ ] Demonstration of hash-guided rescue
- [ ] Counter shows "Rescues: N" in output
- [ ] 100% simulation disclaimers

### Nice-to-Have
- [ ] 100/100 trials pass
- [ ] Visual UI with git verification panel
- [ ] CLI with encode/decode commands
- [ ] Performance benchmarks

### Stretch
- [ ] Git remote helper
- [ ] Incremental push support
- [ ] Hard mode (higher error rates)

---

## 💡 Key Insights

### What's Working
1. **RS library is excellent** - Clean API, works perfectly
2. **Simplified bundle approach** - Less complexity, same demo value
3. **Chunk-level mapping** - More pragmatic than object-level
4. **Clear novel contribution** - Git hashes as erasure hints

### Decisions Made
- ✅ Use wasm-reed-solomon-erasure (not hand-rolled)
- ✅ Treat bundle as payload (not parse packfile)
- ✅ Chunk-level verification (not object-level)
- ✅ Two-pass decoding (standard → erasure-guided)

### Risks Mitigated
- ~~RS library incompatibility~~ → Tested, works great
- ~~Git packfile parsing complexity~~ → Simplified approach
- ~~Windows file locking~~ → Using simple bundle API

---

## 🔥 The Demo Story

**Setup**:
"Here's a git repo with real commits..."

**Encode**:
"We encode it to DNA using Reed-Solomon error correction.
Each chunk maps to specific strands."

**Damage**:
"Now we simulate DNA damage - 7% errors, 5% dropout.
That exceeds RS's normal correction capacity of 72 errors."

**Decode - First Pass**:
"Standard RS decode... fails. Too much damage."

**Git Verification**:
"But wait - we run `git fsck` on the partial data.
Git's own checksums tell us WHICH chunks are corrupt."

**Decode - Second Pass**:
"We flag those shards as erasures and try again.
With erasure hints, RS can correct 2x more!"

**Success**:
"Recovered! `git clone` works, `git fsck` passes.
**Hash-Guided Rescues: 3 chunks saved**"

**The Point**:
"Zero added overhead. Git already carries the checksums.
We just leverage them to double RS's correction power."

---

**Next Session Goal**: Working encoder-v2 with chunk mapping!
