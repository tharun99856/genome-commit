/**
 * Encoder V2: Git-Hash-Guided RS Erasure Coding
 * Full pipeline: Git Bundle → RS Shards → DNA Oligos
 */

import { rsEncode, calculateRSConfig, type RSConfig } from '../ecc/rs-wrapper';
import { createSimpleBundle, type SimpleBundleInfo } from '../git/simple-bundle';
import { createSimpleChunkMap, serializeChunkMap, type ChunkMapMetadata } from './chunk-mapping';
import { screenStrand } from './screening';
import { bitsToBase } from './base-conversion';
import { scramble } from './scrambler';
import { checkConstraints } from './constraints';
import { DEFAULT_CONSTRAINTS, type Oligo, type OligoConstraints } from '../types';

export interface EncodeOptionsV2 {
  redundancy?: number;           // RS redundancy ratio (default: 1.5 = 50% overhead)
  constraints?: OligoConstraints;
  repoPath?: string;             // If encoding from repo
}

export interface EncodeResultV2 {
  oligos: OligoV2[];
  chunkMap: ChunkMapMetadata;
  bundleInfo: SimpleBundleInfo;
  rsConfig: RSConfig;
  stats: EncodeStatsV2;
}

export interface OligoV2 extends Oligo {
  shardIndex: number;            // Which RS shard this represents
  isParityShard: boolean;        // Data or parity?
  chunkIndex?: number;           // For multi-chunk encoding
  totalChunks?: number;          // For multi-chunk encoding
}

export interface EncodeStatsV2 {
  bundleSize: number;
  dataShards: number;
  parityShards: number;
  totalOligos: number;
  redundancyRatio: number;
  avgScreeningAttempts: number;
  allConstraintsPassed: boolean;
}

/**
 * Encode a git repository to DNA oligos with RS error correction
 * 
 * @param repoPath - Path to git repository
 * @param options - Encoding options
 * @returns Encoded oligos and metadata
 */
export async function encodeGitRepo(
  repoPath: string,
  options: EncodeOptionsV2 = {}
): Promise<EncodeResultV2> {
  // Create git bundle
  console.log(`Creating bundle from ${repoPath}...`);
  const bundleInfo = createSimpleBundle(repoPath);
  
  console.log(`Bundle size: ${bundleInfo.size} bytes`);
  console.log(`Refs: ${bundleInfo.refs.join(', ')}`);
  
  // Encode the bundle data
  return encodeGitBundle(bundleInfo.data, options, bundleInfo);
}

/**
 * Encode git bundle data to DNA oligos
 * 
 * @param bundleData - Git bundle bytes
 * @param options - Encoding options
 * @param bundleInfo - Optional bundle metadata
 * @returns Encoded oligos and metadata
 */
export function encodeGitBundle(
  bundleData: Uint8Array,
  options: EncodeOptionsV2 = {},
  bundleInfo?: SimpleBundleInfo
): EncodeResultV2 {
  const redundancy = options.redundancy ?? 1.5;
  const constraints = options.constraints ?? DEFAULT_CONSTRAINTS;
  
  // Calculate optimal RS configuration
  console.log(`Calculating RS config for ${bundleData.length} bytes...`);
  const rsConfig = calculateRSConfig(bundleData.length, redundancy);
  
  console.log(`RS config: ${rsConfig.dataShards} data + ${rsConfig.parityShards} parity shards`);
  console.log(`Shard size: ${rsConfig.shardSize} bytes`);
  
  // Create chunk mapping (simple version: one chunk = whole bundle)
  const chunkMap = createSimpleChunkMap(bundleData.length, rsConfig);
  
  // RS encode
  console.log(`Encoding with Reed-Solomon...`);
  const rsResult = rsEncode(bundleData, rsConfig);
  
  console.log(`Generated ${rsResult.shards.length} shards (${rsResult.dataShards.length} data + ${rsResult.parityShards.length} parity)`);
  
  // Convert each shard to DNA oligo
  console.log(`Converting shards to DNA oligos...`);
  const oligos: OligoV2[] = [];
  let totalScreeningAttempts = 0;
  
  for (let i = 0; i < rsResult.shards.length; i++) {
    const shard = rsResult.shards[i];
    const isParityShard = i >= rsConfig.dataShards;
    
    // Scramble shard
    const scrambled = scramble(shard, i, 0); // salt=0 for v2 (will screen later)
    
    // Convert to bases
    const bases = bitsToBase(scrambled);
    
    // Screen for constraints (try different salts)
    const screenResult = screenStrand(i, shard, {
      ...constraints,
      payloadLength: bases.length
    });
    
    totalScreeningAttempts += screenResult.attempts;
    
    oligos.push({
      index: i,
      sequence: screenResult.strand,
      payload: screenResult.strand,
      salt: screenResult.salt,
      length: screenResult.strand.length,
      shardIndex: i,
      isParityShard
    });
  }
  
  console.log(`Created ${oligos.length} oligos`);
  console.log(`Avg screening attempts: ${(totalScreeningAttempts / oligos.length).toFixed(1)}`);
  
  // Verify all constraints passed
  const allPassed = oligos.every(o => {
    return checkConstraints(o.sequence, constraints).passes;
  });
  
  const bundleInfoResult = bundleInfo ?? {
    size: bundleData.length,
    data: bundleData,
    valid: true,
    refs: []
  };
  
  return {
    oligos,
    chunkMap,
    bundleInfo: bundleInfoResult,
    rsConfig,
    stats: {
      bundleSize: bundleData.length,
      dataShards: rsConfig.dataShards,
      parityShards: rsConfig.parityShards,
      totalOligos: oligos.length,
      redundancyRatio: (rsConfig.dataShards + rsConfig.parityShards) / rsConfig.dataShards,
      avgScreeningAttempts: totalScreeningAttempts / oligos.length,
      allConstraintsPassed: allPassed
    }
  };
}

/**
 * Export encoded result to FASTA + JSON metadata
 * 
 * @param result - Encoding result
 * @returns FASTA string and JSON metadata
 */
export function exportToFASTA(result: EncodeResultV2): {
  fasta: string;
  metadata: string;
} {
  // Build FASTA
  const fastaLines: string[] = [];
  
  for (const oligo of result.oligos) {
    const header = `>oligo_${oligo.index.toString().padStart(4, '0')}`;
    const extra = `shard=${oligo.shardIndex} parity=${oligo.isParityShard} salt=${oligo.salt}`;
    fastaLines.push(`${header} ${extra}`);
    fastaLines.push(oligo.sequence);
  }
  
  const fasta = fastaLines.join('\n') + '\n';
  
  // Build metadata JSON
  const metadata = JSON.stringify({
    bundleSize: result.bundleInfo.size,
    bundleRefs: result.bundleInfo.refs,
    rsConfig: result.rsConfig,
    chunkMap: result.chunkMap,
    stats: result.stats,
    version: '2.0',
    encoded: new Date().toISOString()
  }, null, 2);
  
  return { fasta, metadata };
}

/**
 * Quick helper to get encoding stats without full encode
 * 
 * @param bundleSize - Bundle size in bytes
 * @param redundancy - Target redundancy
 * @returns Estimated stats
 */
export function estimateEncoding(
  bundleSize: number,
  redundancy: number = 1.5
): {
  dataShards: number;
  parityShards: number;
  totalShards: number;
  estimatedOligos: number;
  oligoLength: number;
} {
  const config = calculateRSConfig(bundleSize, redundancy);
  const oligoLength = config.shardSize * 4; // 4 bases per byte (2 bits per base)
  
  return {
    dataShards: config.dataShards,
    parityShards: config.parityShards,
    totalShards: config.dataShards + config.parityShards,
    estimatedOligos: config.dataShards + config.parityShards,
    oligoLength
  };
}
