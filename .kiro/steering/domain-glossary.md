---
inclusion: always
---

# Genome Commit Domain Glossary

## Core Concepts

**Oligo (Oligonucleotide)**
A short DNA strand, typically 100-200 nucleotides. In this project, ~150nt including primers.

**Nucleotide Bases**
A, C, G, T - the four bases that encode information (2 bits per base)

**GC Content**
Percentage of G and C bases in a strand. Must be 40-60% for synthesis feasibility.

**Homopolymer Run**
Consecutive identical bases (e.g., AAAA). Long runs (>3) cause synthesis errors.

**Primer**
Fixed sequence attached to both ends of an oligo for PCR amplification. Not part of the payload.

## Synthesis Constraints

These are chemical/physical requirements for DNA synthesis:

1. **GC Balance**: 40-60% GC content per strand
2. **Max Run Length**: No more than 3 consecutive identical bases
3. **No Primer Motifs**: Payload must not resemble primer sequences
4. **Strand Length**: ~150nt total (excluding primers)

## Error Correction

**Reed-Solomon (RS) Code**
Block error correction code. RS(n, k) encodes k data symbols into n total symbols, correcting up to (n-k)/2 errors.

**Starting Parameters**: RS(255, 111) for hard mode
- 111 data bytes
- 144 parity bytes (56% overhead)
- Corrects up to 72 byte errors
- At 5% per-base error, this gives ~4 sigma headroom

**Erasure**
A known missing symbol (e.g., dropped strand). RS codes correct twice as many erasures as errors.

## Noise Model

**Substitution Error**
One base changes to another (A→T, C→G, etc.). Rate: up to 5% per base.

**Strand Dropout**
Entire oligo is lost during sequencing. Rate: up to 3% of strands.

**Read Coverage**
Number of times each strand is sequenced. Standard mode: ~10 reads/strand.

**Consensus Voting**
Majority vote across reads to determine correct base at each position.

## Git Integration

**Bundle**
A single-file packaged git repository created with `git bundle create`. Contains compressed packfile.

**Content-Addressed**
Git's storage model where every object is named by its SHA-1 hash.

**fsck (File System Check)**
Git's integrity verification: `git fsck` checks that all objects and references are valid.

## Codec Operations

**Encode Pipeline**
1. Git bundle creation
2. Chunking into blocks
3. Outer RS encoding across strands
4. Per-strand: index + salt + payload + inner check
5. Scramble with keystream (deterministic, seeded by index)
6. Map to bases (2 bits → 1 base)
7. Screen against constraints (increment salt until pass)
8. Attach primers
9. Export FASTA

**Decode Pipeline** (reverse)
1. Parse FASTA, strip primers
2. Map bases → bits
3. Descramble with keystream
4. Parse strand records (index, salt, payload, check)
5. Consensus across reads
6. RS decode (erasures for missing indices)
7. Reassemble bundle
8. Verify with `git bundle verify` and `git fsck`

## References

- **Church et al. 2012**: Next-generation digital information storage in DNA
- **Goldman et al. 2013**: Towards practical, high-capacity, low-maintenance information storage in synthesized DNA
- **Erlich & Zielinski 2017**: DNA Fountain enables a robust and efficient storage architecture

---

**Critical Reminder**: This is a simulation. All DNA storage properties are modeled in software. Never claim wet-lab results.
