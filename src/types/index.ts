/**
 * Core type definitions for Genome Commit
 * All simulated DNA storage operations
 */

// ===== Oligo and Strand Types =====

export interface Oligo {
  index: number;
  sequence: string; // Full strand including primers
  payload: string;  // Just the data region
  salt: number;
  length: number;
}

export interface OligoRecord {
  index: number;
  salt: number;
  payload: Uint8Array;
  checksum: number; // Small inner check
}

export interface OligoConstraints {
  minGC: number;        // 0.40
  maxGC: number;        // 0.60
  maxRun: number;       // 3 (max consecutive identical bases)
  payloadLength: number; // ~120-130 nt
  primerLength: number;  // ~10-15 nt each end
}

export interface ConstraintResult {
  passes: boolean;
  gcContent: number;
  maxRun: number;
  length: number;
  violations: string[];
}

// ===== Error Correction Types =====

export interface RSParameters {
  n: number;        // Total symbols (255 for GF(256))
  k: number;        // Data symbols
  primitive: number; // Primitive polynomial
}

export interface RSCodeword {
  symbols: Uint8Array; // n bytes
  isSystematic: boolean;
}

export interface DecodeResult {
  data: Uint8Array;
  errorsDetected: number;
  errorsCorrected: number;
  erasuresProvided: number;
  success: boolean;
}

// ===== Noise Simulation Types =====

export interface NoiseParameters {
  substitutionRate: number; // 0.0 to 1.0 (e.g., 0.05 = 5%)
  dropoutRate: number;      // 0.0 to 1.0 (e.g., 0.03 = 3%)
  readsPerStrand: number;   // Sequencing coverage (e.g., 10)
  seed?: number;            // RNG seed for reproducibility
}

export interface NoisyRead {
  index: number;
  sequence: string;
  errors: ErrorPosition[];
}

export interface ErrorPosition {
  position: number;
  original: string;
  mutated: string;
}

export interface ConsensusResult {
  sequence: string;
  confidence: number[]; // Per-base confidence (0-1)
  corrections: number;  // Bases corrected by consensus
}

// ===== Codec Types =====

export interface EncodeResult {
  oligos: Oligo[];
  metadata: EncodeMetadata;
}

export interface EncodeMetadata {
  originalSize: number;
  oligoCount: number;
  redundancy: number;
  constraints: OligoConstraints;
  rsParams: RSParameters;
  timestamp: number;
}

export interface DecodeMetadata {
  oligosReceived: number;
  oligosDropped: number;
  errorsDetected: number;
  errorsCorrected: number;
  decodedSize: number;
  timestamp: number;
}

// ===== Git Integration Types =====

export interface GitBundle {
  data: Uint8Array;
  refs: string[];
  metadata: BundleMetadata;
}

export interface BundleMetadata {
  size: number;
  commitCount: number;
  branches: string[];
  tags: string[];
}

export interface GitVerificationResult {
  bundleValid: boolean;
  cloneSuccessful: boolean;
  fsckClean: boolean;
  errors: string[];
}

// ===== Testing Types =====

export interface RoundTripTestResult {
  success: boolean;
  originalSize: number;
  encodedOligos: number;
  noisyOligos: number;
  decodedSize: number;
  matchesOriginal: boolean;
  errors: string[];
  metrics: TestMetrics;
}

export interface TestMetrics {
  encodeTimeMs: number;
  decodeTimeMs: number;
  constraintViolations: number;
  errorsInjected: number;
  errorsCorrected: number;
}

// ===== Utility Types =====

export type Base = 'A' | 'C' | 'G' | 'T';

export interface BitMapping {
  '00': Base;
  '01': Base;
  '10': Base;
  '11': Base;
}

export const DEFAULT_BIT_MAPPING: BitMapping = {
  '00': 'A',
  '01': 'C',
  '10': 'G',
  '11': 'T',
};

// ===== Constants =====

export const DEFAULT_CONSTRAINTS: OligoConstraints = {
  minGC: 0.40,
  maxGC: 0.60,
  maxRun: 3,
  payloadLength: 120,
  primerLength: 15,
};

export const RS_HARD_MODE: RSParameters = {
  n: 255,
  k: 111,
  primitive: 0b100011101, // x^8 + x^4 + x^3 + x^2 + 1
};

export const RS_STANDARD_MODE: RSParameters = {
  n: 255,
  k: 200,
  primitive: 0b100011101,
};

export const DEFAULT_PRIMERS = {
  forward: 'CGACTAGCTGATCGA', // 15 nt
  reverse: 'TCGATCAGCTAGTCG', // 15 nt (reverse complement)
};
